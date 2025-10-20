import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { MetricsInterceptor } from './modules/prometheus/metrics.interceptor';
import { PrometheusService } from './modules/prometheus/prometheus.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const prometheusService = app.get(PrometheusService);

  app.useGlobalInterceptors(new MetricsInterceptor(prometheusService));

  const config = new DocumentBuilder()
    .setTitle('Feature Flags API')
    .setDescription('API documentation for Feature Flags and Audit Logs')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);
  await app.listen(3333, '0.0.0.0').then(() => {
    console.log('Server is running');
  });
}
void bootstrap();
