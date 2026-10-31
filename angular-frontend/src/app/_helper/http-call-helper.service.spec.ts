import { TestBed } from '@angular/core/testing';

import { HttpCallHelperService } from './http-call-helper.service';

describe('HttpCallHelperService', () => {
  beforeEach(() => TestBed.configureTestingModule({}));

  it('should be created', () => {
    const service: HttpCallHelperService = TestBed.get(HttpCallHelperService);
    expect(service).toBeTruthy();
  });
});
