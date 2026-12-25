/** Popular routes with their own page. Prices are the lowest fares in the sample data. */
export const ROUTES = [
  {
    "slug": "riga-to-stockholm",
    "from": {
      "iata": "RIX",
      "city": "Riga"
    },
    "to": {
      "iata": "ARN",
      "city": "Stockholm",
      "country": "Sweden"
    },
    "priceFrom": 125,
    "text": "Stockholm is spread over fourteen islands, so water is never far away. The old town, Gamla Stan, is easy to explore on foot."
  },
  {
    "slug": "riga-to-amsterdam",
    "from": {
      "iata": "RIX",
      "city": "Riga"
    },
    "to": {
      "iata": "AMS",
      "city": "Amsterdam",
      "country": "Netherlands"
    },
    "priceFrom": 128,
    "text": "Amsterdam is known for its canal ring, narrow houses and large museums. Trams, boats and bicycles make it simple to get around."
  },
  {
    "slug": "riga-to-brussels",
    "from": {
      "iata": "RIX",
      "city": "Riga"
    },
    "to": {
      "iata": "BRU",
      "city": "Brussels",
      "country": "Belgium"
    },
    "priceFrom": 138,
    "text": "Brussels combines the ornate Grand-Place with the offices of the European Union. Many visitors also come for the chocolate and comic-strip murals."
  },
  {
    "slug": "riga-to-paris",
    "from": {
      "iata": "RIX",
      "city": "Riga"
    },
    "to": {
      "iata": "CDG",
      "city": "Paris",
      "country": "France"
    },
    "priceFrom": 123,
    "text": "Paris offers museums, wide boulevards and riverside walks along the Seine. The metro connects most of the famous sights."
  },
  {
    "slug": "riga-to-copenhagen",
    "from": {
      "iata": "RIX",
      "city": "Riga"
    },
    "to": {
      "iata": "CPH",
      "city": "Copenhagen",
      "country": "Denmark"
    },
    "priceFrom": 134,
    "text": "Copenhagen is compact and friendly to cyclists. The colourful houses of Nyhavn stand right by the harbour."
  },
  {
    "slug": "riga-to-frankfurt",
    "from": {
      "iata": "RIX",
      "city": "Riga"
    },
    "to": {
      "iata": "FRA",
      "city": "Frankfurt am Main",
      "country": "Germany"
    },
    "priceFrom": 139,
    "text": "Frankfurt is a financial centre with a skyline of high-rises beside the river Main. The museum quarter lies on the opposite bank."
  },
  {
    "slug": "riga-to-helsinki",
    "from": {
      "iata": "RIX",
      "city": "Riga"
    },
    "to": {
      "iata": "HEL",
      "city": "Helsinki",
      "country": "Finland"
    },
    "priceFrom": 120,
    "text": "Helsinki is a seaside capital with bold architecture and public saunas. The sea fortress of Suomenlinna is a short ferry ride away."
  },
  {
    "slug": "riga-to-oslo",
    "from": {
      "iata": "RIX",
      "city": "Riga"
    },
    "to": {
      "iata": "OSL",
      "city": "Oslo",
      "country": "Norway"
    },
    "priceFrom": 126,
    "text": "Oslo lies at the head of a fjord with forest close to the city. You can walk on the sloping roof of the opera house."
  },
  {
    "slug": "riga-to-barcelona",
    "from": {
      "iata": "RIX",
      "city": "Riga"
    },
    "to": {
      "iata": "BCN",
      "city": "Barcelona",
      "country": "Spain"
    },
    "priceFrom": 150,
    "text": "Barcelona has city beaches and buildings by Antoni Gaudí. The narrow streets of the Gothic Quarter are best seen on foot."
  }
];

export const findRoute = (slug) => ROUTES.find((r) => r.slug === slug);
