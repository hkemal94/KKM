import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tarihUyarilari } from './kanonTarihleri';

const ozet = (metin: string) => tarihUyarilari(metin).map(u => `${u.kural.ad}|${u.yil}`);

test('başka bir yerin parantez içindeki yılı uyarı vermez', () => {
  assert.deepEqual(ozet("Dondurmacı Kızlar iskelenin yakınında; limandaki kafe ayrı bir yer (2010 sonrası açıldı)."), []);
});

test('kulübün kuruluş yılı statla çelişmez', () => {
  assert.deepEqual(ozet("Dirlik Spor Kulübü, 1957'de kurulan, Stadyum Mahallesi'nde Dirlik Stadı'nın yanında bulunan spor kulübüdür."), []);
});

test('kişinin doğum yılı dükkânla çelişmez', () => {
  assert.deepEqual(ozet("Eylül Alimyeri (1995–), Sade Meyhane ile Dondurmacı Kızlar'ın sahibidir; İskele Mahallesi'nde, kardeşi Ada Alimyeri'den ayrı bir evde yaşar."), []);
});

test('özneyle aynı yan cümlede olmayan ama öznesiz yan cümledeki yıl yakalanır', () => {
  assert.deepEqual(ozet("Dirlik Stadı, Stadyum Mahallesi'nde; 1975'te yapılmıştır."), ['Dirlik Stadı|1975']);
});

test('gerçek çelişkiler yakalanır', () => {
  assert.deepEqual(ozet("Dondurmacı Kızlar 2005'te açıldı."), ['Dondurmacı Kızlar|2005']);
  assert.deepEqual(ozet('Liman İdare Binası (1975)'), ['Liman Mahallesi|1975']);
  assert.deepEqual(ozet("Dirlik Stadı 1975'te açıldı."), ['Dirlik Stadı|1975']);
  assert.deepEqual(ozet("Dirlik Spor Kulübü 1950'de kuruldu."), ['Dirlik Spor Kulübü|1950']);
});

test('eski davranış sürer: uyan yıl ve "önce"', () => {
  assert.deepEqual(ozet("Dirlik Stadı 1981'de yapıldı, 1950'lerde toprak sahaydı."), []);
  assert.deepEqual(ozet("Otelden önce, 1923'te burada bağ vardı."), []);
});
