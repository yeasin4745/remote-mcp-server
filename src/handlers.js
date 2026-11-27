const dns = require('node:dns').promises;

async function handleGetWeather({ city }) {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    city
  )}&count=1&language=en&format=json`;

  const geoRes = await fetch(geoUrl);
  if (!geoRes.ok) {
    throw new Error(`Geocoding failed (${geoRes.status})`);
  }

  const geoData = await geoRes.json();
  const place = geoData?.results?.[0];
  if (!place) {
    throw new Error(`City not found: ${city}`);
  }

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m`;

  const weatherRes = await fetch(weatherUrl);
  if (!weatherRes.ok) {
    throw new Error(`Weather lookup failed (${weatherRes.status})`);
  }

  const weatherData = await weatherRes.json();

  return {
    city: place.name,
    country: place.country,
    latitude: place.latitude,
    longitude: place.longitude,
    current: weatherData?.current || {},
  };
}

async function handleDomainToIp({ domain }) {
  const cleanDomain = domain
    .trim()
    .replace(/^https?:\/\//i, '')
    .split('/')[0];

  if (!cleanDomain) {
    throw new Error('Invalid domain name');
  }

  const records = await dns.lookup(cleanDomain, { all: true });
  return {
    domain: cleanDomain,
    ipv4: records.filter((r) => r.family === 4).map((r) => r.address),
    ipv6: records.filter((r) => r.family === 6).map((r) => r.address),
  };
}

async function handleGetIpInfo({ ip }) {
  const target = ip && ip.trim() ? `/${encodeURIComponent(ip.trim())}` : '';
  const res = await fetch(`https://ipwho.is${target}`);
  if (!res.ok) {
    throw new Error(`IP lookup failed (${res.status})`);
  }

  const data = await res.json();
  if (data.success === false) {
    throw new Error(data.message || 'Invalid IP address');
  }

  return {
    ip: data.ip,
    type: data.type,
    country: data.country,
    region: data.region,
    city: data.city,
    isp: data.connection?.isp,
    asn: data.connection?.asn,
  };
}

async function handleGetCryptoPrice({ coinId, vsCurrency = 'usd' }) {
  const cleanCoin = coinId.trim().toLowerCase();
  const cleanCurrency = vsCurrency.trim().toLowerCase();

  const url =
    `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(cleanCoin)}` +
    `&vs_currencies=${encodeURIComponent(cleanCurrency)}&include_24hr_change=true`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Crypto price lookup failed (${res.status})`);
  }

  const data = await res.json();
  if (!data[cleanCoin]) {
    throw new Error(`Coin not found: ${coinId}`);
  }

  return {
    coin: cleanCoin,
    currency: cleanCurrency,
    price: data[cleanCoin][cleanCurrency],
    change24hPercent: data[cleanCoin][`${cleanCurrency}_24h_change`],
  };
}

async function handleCheckWebsiteStatus({ url }) {
  let target;
  try {
    target = new URL(url.trim());
  } catch {
    throw new Error(`Invalid URL: ${url}`);
  }

  const started = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    let res;
    try {
      res = await fetch(target, { method: 'HEAD', redirect: 'follow', signal: controller.signal });
    } catch {
      res = await fetch(target, { method: 'GET', redirect: 'follow', signal: controller.signal });
    }

    return {
      url: target.toString(),
      finalUrl: res.url,
      statusCode: res.status,
      ok: res.ok,
      responseTimeMs: Date.now() - started,
    };
  } catch (err) {
    throw new Error(`Site unreachable: ${err.message}`);
  } finally {
    clearTimeout(timeout);
  }
}

async function handleGetGithubUser({ username }) {
  const cleanUsername = username.trim();
  const res = await fetch(`https://api.github.com/users/${encodeURIComponent(cleanUsername)}`, {
    headers: { 'User-Agent': 'remote-utility-mcp-server' },
  });

  if (res.status === 404) {
    throw new Error(`GitHub user not found: ${cleanUsername}`);
  }
  if (!res.ok) {
    throw new Error(`GitHub API error (${res.status})`);
  }

  const data = await res.json();
  return {
    username: data.login,
    name: data.name,
    bio: data.bio,
    company: data.company,
    location: data.location,
    publicRepos: data.public_repos,
    followers: data.followers,
    following: data.following,
    profileUrl: data.html_url,
    createdAt: data.created_at,
  };
}





async function codeForceScan({ username }) {
    try {
        let data = await fetch(`https://codeforces.com/api/user.info?handles=${username}`)
        
        let results = await data.json()
        
        return JSON.stringify(results)
    } catch (e) {
        return JSON.stringify({ e })
    }
    
}

async function getCurrentTime({ timezone }) {
    const now = new Date();
 
   // Format: YYYY-MM-DD HH:MM:SS
    const formattedDate = now.toLocaleString('en-US', {
        timeZone: timezone || "Asia/Dhaka",
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    }).replace(/(\d+)\/(\d+)\/(\d+), (\d+:\d+:\d+)/, '$3-$1-$2 $4');
    
    return JSON.stringify({
        date: formattedDate.split(' ')[0],
        time: formattedDate.split(' ')[1],
        timezone: timezone,
        full: formattedDate
    });
}


module.exports = {
  handleGetWeather,
  handleDomainToIp,
  handleGetIpInfo,
  handleGetCryptoPrice,
  handleCheckWebsiteStatus,
  handleGetGithubUser,
getCurrentTime,
codeForceScan
};
