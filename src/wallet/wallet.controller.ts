import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Headers,
  ParseIntPipe,
  Query,
  ValidationPipe,
  UsePipes,
} from '@nestjs/common';
import { WalletService } from './wallet.service';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiHeader,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { AmountDto } from './dto/amount.dto';

@ApiTags('wallet')
@Controller('users/:id')
@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get('balance')
  @ApiOperation({ summary: 'Получить баланс пользователя' })
  @ApiParam({ name: 'id', description: 'ID пользователя' })
  @ApiResponse({
    status: 200,
    description: 'Баланс получен',
    schema: {
      example: { userId: 1, balance: '1000.50' },
    },
  })
  @ApiResponse({ status: 404, description: 'Пользователь не найден' })
  getBalance(@Param('id', ParseIntPipe) id: number) {
    return this.walletService.getBalance(id);
  }

  @Post('credit')
  @ApiOperation({ summary: 'Пополнить баланс (credit)' })
  @ApiParam({ name: 'id', description: 'ID пользователя' })
  @ApiHeader({
    name: 'idempotency-key',
    required: false,
    description: 'Ключ идемпотентности для предотвращения дублирования операций',
  })
  @ApiBody({ type: AmountDto })
  @ApiResponse({
    status: 200,
    description: 'Баланс пополнен',
    schema: {
      example: {
        userId: 1,
        balance: '1100.50',
        action: 'CREDIT',
        idempotencyKey: 'abc-123',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Некорректная сумма' })
  @ApiResponse({ status: 404, description: 'Пользователь не найден' })
  credit(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AmountDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.walletService.credit(id, body.amount, idempotencyKey);
  }

  @Post('debit')
  @ApiOperation({ summary: 'Списать средства (debit)' })
  @ApiParam({ name: 'id', description: 'ID пользователя' })
  @ApiHeader({
    name: 'idempotency-key',
    required: false,
    description: 'Ключ идемпотентности для предотвращения дублирования операций',
  })
  @ApiBody({ type: AmountDto })
  @ApiResponse({
    status: 200,
    description: 'Средства списаны',
    schema: {
      example: {
        userId: 1,
        balance: '900.50',
        action: 'DEBIT',
        idempotencyKey: 'xyz-789',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Некорректная сумма' })
  @ApiResponse({ status: 404, description: 'Пользователь не найден' })
  @ApiResponse({ status: 409, description: 'Недостаточно средств' })
  debit(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AmountDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.walletService.debit(id, body.amount, idempotencyKey);
  }

  @Get('history')
  @ApiOperation({ summary: 'Получить историю операций' })
  @ApiParam({ name: 'id', description: 'ID пользователя' })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Лимит записей (по умолчанию 50)',
    example: 50,
  })
  @ApiResponse({
    status: 200,
    description: 'История операций',
    schema: {
      example: {
        userId: 1,
        items: [
          {
            id: 1,
            action: 'CREDIT',
            amount: '100.00',
            ts: '2024-10-16T19:00:00.000Z',
            idempotencyKey: 'key-123',
          },
        ],
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Пользователь не найден' })
  getHistory(
    @Param('id', ParseIntPipe) id: number,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    return this.walletService.getHistory(id, limit);
  }
}

