import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();

  const port = parseInt(process.env.PORT ?? '3001', 10);

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.TCP,
    options: { host: '0.0.0.0', port },
  });

  await app.startAllMicroservices();
  await app.listen(port + 100); // HTTP on 3101 for /liquidity/summary
  console.log(`Liquidity TCP on ${port}, HTTP on ${port + 100}`);
}

bootstrap();
