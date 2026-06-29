import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  console.log(`Osyte Holdings GraphQL API on http://localhost:${port}`);
  console.log(`GraphQL Playground: http://localhost:${port}/graphql`);
  console.log(`POST valuations: http://localhost:${port}/valuations`);
  console.log(`Role header: x-role: admin | portfolio_manager | viewer`);
}

bootstrap();
