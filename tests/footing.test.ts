import {test} from 'node:test'
import assert from 'node:assert/strict'
import {footing,acoustic,runners} from '../map/footing.ts'
test('all rendered rugs soften contact and bare boards remain distinct from catwalks',()=>{
 for(const [x,,z] of runners)assert.equal(footing(x,z),'textile')
 assert.equal(footing(-11,-7.13),'wood')
 assert.equal(footing(-18,-7.13),'tile')
 assert.equal(footing(-8,11),'balcony')
 assert.equal(footing(4.25,0),'balcony')
 assert.equal(footing(1,3.5),'roof')
 assert.equal(footing(-12.5,10.95),'planks')
})
test('outside, open well, apartment, hard kitchen and bathroom',()=>{
 assert.equal(acoustic(-19,11),'open')
 assert.equal(acoustic(-3,0),'court')
 assert.equal(acoustic(-19.3,7.4),'room')
 assert.equal(acoustic(-18.6,-7.3),'hard')
 assert.equal(acoustic(-12,-11),'hard')
})
