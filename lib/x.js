import querystring from 'querystring'

const getBearerToken = () => process.env.X_BEARER_TOKEN || process.env.TWITTER_BEARER_TOKEN

export const getTweets = async (ids) => {
  if (!ids || ids.length === 0) {
    return []
  }

  const bearerToken = getBearerToken()
  if (!bearerToken) {
    return []
  }

  try {
    const queryParams = querystring.stringify({
      ids: ids.join(','),
      expansions:
        'author_id,attachments.media_keys,referenced_tweets.id,referenced_tweets.id.author_id',
      'tweet.fields':
        'attachments,author_id,public_metrics,created_at,id,in_reply_to_user_id,referenced_tweets,text',
      'user.fields': 'id,name,profile_image_url,protected,url,username,verified',
      'media.fields':
        'duration_ms,height,media_key,preview_image_url,type,url,width,public_metrics',
    })

    const response = await fetch(`https://api.x.com/2/tweets?${queryParams}`, {
      headers: {
        Authorization: `Bearer ${bearerToken}`,
      },
    })

    if (!response.ok) {
      return []
    }

    const tweets = await response.json()

    if (!tweets || !tweets.data || !Array.isArray(tweets.data)) {
      return []
    }

    const getAuthorInfo = (author_id) => {
      return tweets.includes?.users?.find((user) => user.id === author_id)
    }

    const getReferencedTweets = (mainTweet) => {
      return (
        mainTweet?.referenced_tweets?.map((referencedTweet) => {
          const fullReferencedTweet = tweets.includes?.tweets?.find(
            (tweet) => tweet.id === referencedTweet.id
          )

          return {
            type: referencedTweet.type,
            author: fullReferencedTweet ? getAuthorInfo(fullReferencedTweet.author_id) : undefined,
            ...fullReferencedTweet,
          }
        }) || []
      )
    }

    return tweets.data.reduce((allTweets, tweet) => {
      const tweetWithAuthor = {
        ...tweet,
        media:
          tweet?.attachments?.media_keys?.map((key) =>
            tweets.includes?.media?.find((media) => media.media_key === key)
          ) || [],
        referenced_tweets: getReferencedTweets(tweet),
        author: getAuthorInfo(tweet.author_id),
      }

      return [tweetWithAuthor, ...allTweets]
    }, [])
  } catch (error) {
    console.error('Error fetching X posts:', error)
    return []
  }
}

const fetchFromXApi = async (username, bearerToken) => {
  const url = `https://api.x.com/2/users/by/username/${encodeURIComponent(
    username
  )}?user.fields=created_at,description,profile_image_url,public_metrics`
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${bearerToken}`,
    },
  })

  if (!response.ok) {
    return null
  }

  const data = await response.json()
  if (!data?.data?.public_metrics) {
    return null
  }

  return data
}

const fetchFromFxTwitter = async (username) => {
  const response = await fetch(`https://api.fxtwitter.com/${encodeURIComponent(username)}`, {
    headers: {
      'User-Agent': 'musing-pw-portfolio',
      Accept: 'application/json',
    },
  })

  if (!response.ok) {
    return null
  }

  const json = await response.json()
  const user = json?.user
  if (!user || (user.followers === undefined && user.following === undefined)) {
    return null
  }

  return {
    data: {
      id: user.id || null,
      name: user.name || username,
      username: user.screen_name || username,
      description: user.description || '',
      profile_image_url: user.avatar_url || '',
      public_metrics: {
        followers_count: Number(user.followers ?? 0),
        following_count: Number(user.following ?? 0),
        tweet_count: Number(user.tweets ?? 0),
      },
    },
  }
}

const fetchFromSyndication = async (username) => {
  const response = await fetch(
    `https://cdn.syndication.twimg.com/widgets/followbutton/info.json?screen_names=${encodeURIComponent(
      username
    )}`,
    {
      headers: {
        'User-Agent': 'musing-pw-portfolio',
      },
    }
  )

  if (!response.ok) {
    return null
  }

  const list = await response.json()
  const entry = Array.isArray(list) ? list[0] : null
  if (!entry || entry.followers_count === undefined) {
    return null
  }

  return {
    data: {
      id: entry.id || null,
      name: entry.name || username,
      username: entry.screen_name || username,
      public_metrics: {
        followers_count: Number(entry.followers_count ?? 0),
        following_count: null,
        tweet_count: null,
      },
    },
  }
}

export const getUser = async (username) => {
  try {
    const bearerToken = getBearerToken()
    if (bearerToken) {
      const apiResult = await fetchFromXApi(username, bearerToken).catch(() => null)
      if (apiResult) {
        return apiResult
      }
    }

    const fxResult = await fetchFromFxTwitter(username).catch(() => null)
    if (fxResult) {
      return fxResult
    }

    const syndicationResult = await fetchFromSyndication(username).catch(() => null)
    if (syndicationResult) {
      return syndicationResult
    }

    return null
  } catch (error) {
    console.error('Error fetching X user:', error.message)
    return null
  }
}
