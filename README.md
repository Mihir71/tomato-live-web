# Tomato Live: the demo page

**Open it: https://mihir71.github.io/tomato-live-web/**

Pick one of six cities and one of its three restaurants, order dinner, and follow a real order through the [Tomato Live](https://github.com/Mihir71/tomato-live) server: the kitchen accepts it, the nearest rider gets it, and you watch them ride to your door. Then try to break the server with five buttons.

You can also sign up as a customer, a restaurant or a rider and play one side of an order yourself. Every browser tab has its own login, so one person can play all sides at once.

Payments are pretend, and so are the restaurants and riders of the demo. The server, the database and every answer on the page are real.

## Run it on your computer

Start the backend first, as its README describes, with `WEB_URL=http://localhost:5173/` in its `.env`. Then:

```bash
npm ci
npm run dev
```

Open http://localhost:5173.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the page and shows every change at once |
| `npm test` | Runs the tests. They need no server |
| `npm run build` | Checks the types and builds the page into `dist` |
| `npm run routes` | Downloads the roads again, after a place in `src/demo/cities.ts` has changed |

`.env.development` and `.env.production` hold the address of the server.

## How it works

| Folder | What is in it |
|---|---|
| `src/api` | Sends requests, reads the live stream, remembers the login, and keeps the list of calls |
| `src/demo` | Plays one order (`order-demo.ts`) and rush hour (`rush-hour.ts`), without any React |
| `src/map` | The streets, the rider's road, and a simple drawing for when the map cannot load |
| `src/views` | What you see. `account` has the forms to sign up and log in, `desks` one screen for each role |

- **Status, rider position and arrival time come only from the live stream.** Between two positions, the rider glides along the road.
- **The demo plays all roles.** It creates its own customer, restaurant and riders with the test address of the server, so it needs no login. The server must run with `EVAL_ENABLED=true`.
- **No secret is in the page.** The server signs the pretend payment itself.
- **The demo cannot disturb other tests.** Dispatch asks riders within 10 km. So the orders happen in smaller cities, far from the big ones, and rush hour happens in the Arabian Sea.
- **A forgotten page finishes its order by itself** after a minute, and then sends nothing. The free database can sleep again.

- **The screens for people who logged in ask the server again every few seconds.** The customer's open order also uses the live stream. After ten minutes without a touch they stop, too.
- **A rider rides with a button.** The page sends positions along a straight line, much faster than in real life.

## Accounts to try

The server's README has the password.

| Email | Who |
|---|---|
| `customer@tomato.test` | A customer |
| `kitchen@tomato.test` | Tomato Kitchen in Mysuru, with a menu |
| `scooter@tomato.test` | A rider for that kitchen |
| `admin@tomato.test` | Approves restaurants and riders who signed up |

Built with React, Vite, Tailwind CSS and MapLibre. Map: [OpenFreeMap](https://openfreemap.org), © OpenMapTiles, data from OpenStreetMap. Roads: [OSRM](https://project-osrm.org).
