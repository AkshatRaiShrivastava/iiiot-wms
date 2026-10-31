import { NullCheckPipePipe } from './null-check-pipe.pipe';

describe('NullCheckPipePipe', () => {
  it('create an instance', () => {
    const pipe = new NullCheckPipePipe();
    expect(pipe).toBeTruthy();
  });
});
