import { TestBed } from '@angular/core/testing';

import { UrlSeriliazeService } from './url-seriliaze.service';

describe('UrlSeriliazeService', () => {
  let service: UrlSeriliazeService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(UrlSeriliazeService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
