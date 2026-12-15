export interface Reel {
  title: string
  video: string
  poster: string
  captions?: string
}

// Only public, approved clips. Keys match store product IDs or project slugs.
export const productVideos: Partial<Record<string, Reel>> = {
  'paper-towel-dispenser': {
    title: 'Paper towel dispenser in use',
    video: '/reels/xyz.mp4', poster: '/reels/xyz.jpg',
  },
}

export const projectVideos: Partial<Record<string, Reel>> = {}
