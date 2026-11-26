/* eslint-disable import/no-anonymous-default-export */
import { getUser } from '@/lib/x'
import siteMetadata from '@/data/siteMetadata'

export default async (_, res) => {
  try {
    const username =
      siteMetadata.socialAccount?.x || siteMetadata.socialAccount?.twitter || 'harshshah_15'
    const response = await getUser(username)

    if (!response || !response.data) {
      res.setHeader('Cache-Control', 'no-store')
      return res.status(200).json({ user: null })
    }

    const user = {
      ...response.data,
    }

    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=1800')

    return res.status(200).json({ user })
  } catch (error) {
    console.error('X User API Error:', error.message)
    res.setHeader('Cache-Control', 'no-store')
    return res.status(200).json({ user: null })
  }
}
