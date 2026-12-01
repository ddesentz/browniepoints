import { friendlyError } from './errors';

describe('friendlyError', () => {
  it('maps database function errors to friendly copy', () => {
    expect(friendlyError({ message: 'insufficient_brownies' })).toMatch(/enough brownies/);
    expect(friendlyError({ message: 'cannot_review_own_achievement' })).toMatch(/partner/);
  });

  it('passes unknown messages through', () => {
    expect(friendlyError(new Error('network down'))).toBe('network down');
    expect(friendlyError('boom')).toBe('boom');
  });
});
