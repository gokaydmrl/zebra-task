import { Test } from '@nestjs/testing';
import { FeatureController } from './features.controller';
import { FeatureService } from './features.service';

describe('FeatureController', () => {
  let controller: FeatureController;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [FeatureController],
      providers: [
        {
          provide: FeatureService,
          useValue: {
            getFeatures: jest.fn(() =>
              Promise.resolve({ success: true, data: [] }),
            ),
            upsertFeatureFlag: jest.fn(() =>
              Promise.resolve({ success: true }),
            ),
            deleteFlag: jest.fn(() => Promise.resolve({ success: true })),
          },
        },
      ],
    }).compile();

    controller = moduleRef.get(FeatureController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
