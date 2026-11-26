import useSWR from 'swr'
import fetcher from 'lib/fetcher'
import MetricCard from 'components/metrics/Card'

export default function XCard({ type }) {
  const { data } = useSWR('/api/x-user', fetcher)

  const metrics = data?.user?.public_metrics
  const followers =
    metrics?.followers_count !== null && metrics?.followers_count !== undefined
      ? Number(metrics.followers_count)
      : null
  const following =
    metrics?.following_count !== null && metrics?.following_count !== undefined
      ? Number(metrics.following_count)
      : null
  const count =
    metrics?.tweet_count !== null && metrics?.tweet_count !== undefined
      ? Number(metrics.tweet_count)
      : null
  const username = data?.user?.username || 'harshshah_15'

  const link = `https://x.com/${username}`

  return (
    <>
      {type == 'followers' && (
        <MetricCard header="X Followers" link={link} metric={followers} isCurrency={false} />
      )}
      {type == 'following' && (
        <MetricCard header="X Following" link={link} metric={following} isCurrency={false} />
      )}
      {(type == 'total_posts' || type == 'total_tweets') && (
        <MetricCard header="X Posts" link={link} metric={count} isCurrency={false} />
      )}
    </>
  )
}
