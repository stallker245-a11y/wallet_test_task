import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiResponse({ status: 200, description: 'Сервер работает' })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  @ApiResponse({
    status: 200,
    description: 'Сервер работает',
    schema: {
      example: { status: 'ok', timestamp: '2024-10-16T19:00:00.000Z' },
    },
  })
  getHealth() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
