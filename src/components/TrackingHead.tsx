/**
 * Analytics and ad tags for every page. Each tag is emitted only when its id is set, so the site
 * builds and runs cleanly with none. Ids are public (NEXT_PUBLIC_*) and live in the environment:
 *   NEXT_PUBLIC_UMAMI_SRC + NEXT_PUBLIC_UMAMI_WEBSITE_ID   first-party analytics
 *   NEXT_PUBLIC_META_PIXEL_ID                              Meta Pixel
 *   NEXT_PUBLIC_GA_ID (G-…), NEXT_PUBLIC_GOOGLE_ADS_ID (AW-…)   Google tag
 *   NEXT_PUBLIC_LINKEDIN_PARTNER_ID                        LinkedIn Insight Tag
 */
const env = process.env;
const ok = (v: string | undefined, re: RegExp) => (v && re.test(v) ? v : undefined);

export function TrackingHead() {
  const umamiSrc = env.NEXT_PUBLIC_UMAMI_SRC;
  const umamiId = env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
  const meta = ok(env.NEXT_PUBLIC_META_PIXEL_ID, /^\d+$/);
  const ga = ok(env.NEXT_PUBLIC_GA_ID, /^G-[A-Z0-9]+$/);
  const ads = ok(env.NEXT_PUBLIC_GOOGLE_ADS_ID, /^AW-\d+$/);
  const linkedin = ok(env.NEXT_PUBLIC_LINKEDIN_PARTNER_ID, /^\d+$/);
  const gtagIds = [ga, ads].filter(Boolean) as string[];

  return (
    <head>
      {umamiSrc && umamiId ? <script defer src={umamiSrc} data-website-id={umamiId} /> : null}
      {gtagIds.length > 0 ? (
        <>
          <script async src={`https://www.googletagmanager.com/gtag/js?id=${gtagIds[0]}`} />
          <script
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${gtagIds.map((id) => `gtag('config','${id}');`).join("")}`,
            }}
          />
        </>
      ) : null}
      {meta ? (
        <script
          dangerouslySetInnerHTML={{
            __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${meta}');fbq('track','PageView');`,
          }}
        />
      ) : null}
      {linkedin ? (
        <script
          dangerouslySetInnerHTML={{
            __html: `window._linkedin_partner_id='${linkedin}';window._linkedin_data_partner_ids=window._linkedin_data_partner_ids||[];window._linkedin_data_partner_ids.push('${linkedin}');(function(l){if(!l){window.lintrk=function(a,b){window.lintrk.q.push([a,b])};window.lintrk.q=[]}var s=document.getElementsByTagName('script')[0];var b=document.createElement('script');b.type='text/javascript';b.async=true;b.src='https://snap.licdn.com/li.lms-analytics/insight.min.js';s.parentNode.insertBefore(b,s);})(window.lintrk);`,
          }}
        />
      ) : null}
    </head>
  );
}
