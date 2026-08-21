import coverHero from '@/static/covers/home-hero-food.jpg'
import coverGuide from '@/static/covers/photo-guide-light.jpg'
import coverMenu from '@/static/covers/result-menu-light.jpg'
import coverPoster from '@/static/covers/result-poster-light.jpg'
import coverTakeaway from '@/static/covers/result-takeaway-light.jpg'
import coverUpload from '@/static/covers/upload-illustration-v2.png'

const ALL_COVERS = Object.freeze([
  coverMenu,
  coverHero,
  coverGuide,
  coverTakeaway,
  coverPoster,
  coverUpload,
])

export const MODE_COVERS = Object.freeze({
  menu: ALL_COVERS,
  takeaway: [
    ALL_COVERS[3],
    ALL_COVERS[0],
    ALL_COVERS[1],
    ALL_COVERS[4],
    ALL_COVERS[2],
    ALL_COVERS[5],
  ],
  poster: [
    ALL_COVERS[4],
    ALL_COVERS[0],
    ALL_COVERS[2],
    ALL_COVERS[1],
    ALL_COVERS[3],
    ALL_COVERS[5],
  ],
})

export const getTemplateCover = (mode, index = 0) => {
  const covers = MODE_COVERS[mode] || MODE_COVERS.menu
  return covers[index % covers.length]
}

export const SCENE_COVERS = Object.freeze({
  hero: coverHero,
  guide: coverGuide,
  menu: coverMenu,
  poster: coverPoster,
  takeaway: coverTakeaway,
  upload: coverUpload,
})

export const decorateTemplates = (mode, templates = []) => {
  const covers = MODE_COVERS[mode] || MODE_COVERS.menu
  return templates.map((item, index) => ({
    ...item,
    cover: covers[index % covers.length],
  }))
}
