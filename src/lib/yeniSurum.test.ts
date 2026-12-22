import test from 'node:test';
import assert from 'node:assert/strict';
import { anaDosya, surumFarkli } from './yeniSurum';

test('ana dosyanın adı sayfadan okunur', () => {
  assert.equal(anaDosya('<script type="module" crossorigin src="/assets/index-BW1urOc7.js"></script>'), 'assets/index-BW1urOc7.js');
  assert.equal(anaDosya('<script type="module" src="/src/main.tsx"></script>'), null);
  assert.equal(anaDosya(''), null);
});

test('yalnız iki ad da bilinip farklıysa yeni sürüm var', () => {
  assert.equal(surumFarkli('assets/index-a.js', 'assets/index-b.js'), true);
  assert.equal(surumFarkli('assets/index-a.js', 'assets/index-a.js'), false);
  assert.equal(surumFarkli('assets/index-a.js', null), false);
  assert.equal(surumFarkli(null, 'assets/index-b.js'), false);
});
