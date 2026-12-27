import test from 'node:test'
import assert from 'node:assert/strict'
import {shellPalette} from '../src/shell-colors.ts'

test('ordinary palettes retain solids and pairs at every Rainbow Powder level',()=>{
  for(let level=0;level<=3;level++){
    const counts={1:0,2:0,8:0}
    for(let i=0;i<100;i++){
      const palette=shellPalette({rainbowLevel:level},()=>(i+.5)/100)
      counts[new Set(palette).size]++
    }
    assert.deepEqual(counts,{1:75-5*level,2:25,8:5*level})
  }
})

test('scripted colors, gold and willows take precedence over Rainbow Powder',()=>{
  for(const options of [{color:'#ff1133',pattern:'willow'},{gold:true},{pattern:'willow'}]){
    assert.deepEqual(shellPalette({...options,rainbowLevel:3},()=>0),options.color?[options.color]:['#ffc56c','#fff3d1'])
  }
})
