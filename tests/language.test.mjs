import test from 'node:test'
import assert from 'node:assert/strict'
import { configure, detectLocale, languages, t } from '../src/i18n.ts'
import { upgrades } from '../src/economy.ts'

test('automatic mode respects explicit region, supports language-only tags and defaults to English', () => {
  for (const [tag,result] of [['en-DK','da-DK'],['pt-PT','en-GB'],['fr-CA','en-GB'],['de','en-GB'],['ja','ja-JP'],['invalid!','en-GB']])
    assert.equal(detectLocale(tag),result)
  for (const [tag] of languages) assert.equal(detectLocale(tag),tag)
})
test('manual language takes precedence and localizes the upgrade catalog', () => {
  for (const [code] of languages.slice(1)) {
    configure(code,'en-US')
    for (const u of Object.values(upgrades)) {
      assert.notEqual(t(u.name),u.name)
      assert.notEqual(t(u.effect),u.effect)
    }
    assert.ok(!t('Opens at {n} launches',{n:'450'}).includes('{n}'))
  }
})
