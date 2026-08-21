import assert from 'node:assert/strict'
import test from 'node:test'
import { dishesToUploadImages, mergeUploadImagesWithDishes } from './draftSession.js'

test('deleting one dish on step 2 removes that photo when returning to upload', () => {
  const uploadImages = [
    { id: 'img-1', url: 'cloud://a.jpg', status: 'passed' },
    { id: 'img-2', url: 'cloud://b.jpg', status: 'passed' },
    { id: 'img-3', url: 'cloud://c.jpg', status: 'passed' },
  ]
  const dishesAfterDelete = [
    { id: 'dish-1', imageId: 'img-1', imageUrl: 'cloud://a.jpg' },
    { id: 'dish-3', imageId: 'img-3', imageUrl: 'cloud://c.jpg' },
  ]

  const nextImages = mergeUploadImagesWithDishes(uploadImages, dishesAfterDelete)

  assert.equal(nextImages.length, 2)
  assert.deepEqual(
    nextImages.map((item) => item.url),
    ['cloud://a.jpg', 'cloud://c.jpg'],
  )
})

test('keeps newly picked upload photos that are not recognized yet', () => {
  const uploadImages = [
    { id: 'img-1', url: 'cloud://a.jpg', status: 'passed' },
    { id: 'img-2', url: 'cloud://b.jpg', status: 'passed' },
    { id: 'new-3', url: 'wxfile://tmp-c.jpg', status: 'pending' },
  ]
  const dishes = [
    { id: 'dish-1', imageId: 'img-1', imageUrl: 'cloud://a.jpg' },
    { id: 'dish-2', imageId: 'img-2', imageUrl: 'cloud://b.jpg' },
  ]

  const nextImages = mergeUploadImagesWithDishes(uploadImages, dishes)

  assert.equal(nextImages.length, 3)
  assert.equal(nextImages[2].url, 'wxfile://tmp-c.jpg')
})

test('step1 3 photos → step2 delete 1 → step1 shows 2', () => {
  const step1 = [
    { id: 'p1', url: 'https://img/1.jpg', status: 'passed' },
    { id: 'p2', url: 'https://img/2.jpg', status: 'passed' },
    { id: 'p3', url: 'https://img/3.jpg', status: 'passed' },
  ]
  const step2Dishes = [
    { imageId: 'p1', imageUrl: 'https://img/1.jpg', name: '红烧肉' },
    { imageId: 'p2', imageUrl: 'https://img/2.jpg', name: '清炒时蔬' },
    { imageId: 'p3', imageUrl: 'https://img/3.jpg', name: '例汤' },
  ]

  assert.equal(mergeUploadImagesWithDishes(step1, step2Dishes).length, 3)

  const afterDelete = step2Dishes.filter((item) => item.imageId !== 'p2')
  const backToStep1 = mergeUploadImagesWithDishes(step1, afterDelete)

  assert.equal(backToStep1.length, 2)
  assert.deepEqual(
    backToStep1.map((item) => item.id),
    ['p1', 'p3'],
  )
})

test('maps dishes back to upload photos', () => {
  const photos = dishesToUploadImages([
    { id: 'dish-1', imageId: 'file-1', imageUrl: 'cloud://one.jpg' },
    { id: 'dish-2', imageUrl: 'cloud://two.jpg' },
  ])

  assert.equal(photos.length, 2)
  assert.equal(photos[0].id, 'file-1')
  assert.equal(photos[0].status, 'passed')
  assert.equal(photos[1].id, 'dish-2')
})
