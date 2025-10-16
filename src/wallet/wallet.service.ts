import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as crypto from 'crypto';

@Injectable()
export class WalletService {
  constructor(private prisma: PrismaService) {}

 
  async getBalance(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      userId: user.id,
      balance: user.balance.toFixed(2),
    };
  }


  async credit(userId: number, amount: number, idempotencyKey?: string) {
    return this.changeBalance(userId, amount, 'CREDIT', idempotencyKey);
  }

  
  async debit(userId: number, amount: number, idempotencyKey?: string) {
    return this.changeBalance(userId, amount, 'DEBIT', idempotencyKey);
  }


  private async changeBalance(
    userId: number,
    amount: number,
    action: 'CREDIT' | 'DEBIT',
    idempotencyKey?: string,
  ) {
    if (amount <= 0) {
      throw new BadRequestException('Amount must be positive');
    }

    const finalKey = idempotencyKey || crypto.randomUUID();

    return this.prisma.$transaction(
      async (tx) => {
        const user = await tx.user.findUnique({
          where: { id: userId },
        });

        if (!user) {
          throw new NotFoundException('User not found');
        }

        const existingOperation = await tx.paymentHistory.findUnique({
          where: {
            userId_idempotencyKey: {
              userId,
              idempotencyKey: finalKey,
            },
          },
        });

        if (existingOperation) {
          return {
            userId,
            balance: user.balance.toFixed(2),
            action: existingOperation.action,
            idempotencyKey: finalKey,
            message: 'Operation already processed (idempotent)',
          };
        }

        let newBalance: number;
        if (action === 'CREDIT') {
          newBalance = user.balance.add(amount);
        } else {
          if (user.balance.lessThan(amount)) {
            throw new ConflictException('INSUFFICIENT_FUNDS');
          }
          newBalance = user.balance.sub(amount);
        }

        await tx.user.update({
          where: { id: userId },
          data: { balance: newBalance },
        });

        await tx.paymentHistory.create({
          data: {
            userId,
            amount: amount,
            action,
            idempotencyKey: finalKey,
          },
        });

        return {
          userId,
          balance: newBalance.toFixed(2),
          action,
          idempotencyKey: finalKey,
        };
      },
      {
        isolationLevel: 'ReadCommitted',
        maxWait: 5000,
        timeout: 10000,
      },
    );
  }

 
  async getHistory(userId: number, limit = 50) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const items = await this.prisma.paymentHistory.findMany({
      where: { userId },
      orderBy: { ts: 'desc' },
      take: limit,
      select: {
        id: true,
        action: true,
        amount: true,
        ts: true,
        idempotencyKey: true,
      },
    });

    return {
      userId,
      items: items.map((item) => ({
        ...item,
        amount: item.amount.toFixed(2),
      })),
    };
  }
}

