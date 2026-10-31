import { TestBed } from '@angular/core/testing';

import { AnonymousdataserviceService } from './anonymousdataservice.service';

describe('AnonymousdataserviceService', () => {
  let service: AnonymousdataserviceService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AnonymousdataserviceService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
