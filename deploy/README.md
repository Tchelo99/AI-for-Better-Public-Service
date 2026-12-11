# Deploying the web app on the team VM

The VM is shared: never stop, change or remove containers, volumes or networks that are
not ours (`tajma3t-web`, volume `tajma3t_data`). Connection details (host, user, key) stay
in your own SSH config, never in this repo.

## First deploy

1. On the VM, clone the repo and enter it.
2. `cp deploy/.env.deploy.example deploy/.env.deploy` and fill in `CADDY_NETWORK` (the
   existing Caddy container's network, see `docker network ls`), `PUBLIC_HOST` and
   optionally `ANTHROPIC_API_KEY`.
3. `docker compose --env-file deploy/.env.deploy up -d --build`
   First start applies migrations and seeds the fictional demo data into the
   `tajma3t_data` volume; later starts keep the data.
4. Check: `docker compose --env-file deploy/.env.deploy ps` (healthy) and
   `docker logs tajma3t-web` (`[bootstrap] ...` then the Next.js ready line).
5. Caddy (ask the team first: it serves other sites): back up the Caddyfile, append
   `deploy/Caddyfile.snippet` with the real hostname, then validate before reloading:
   `docker exec <caddy-container> caddy validate --config /etc/caddy/Caddyfile`
   `docker exec <caddy-container> caddy reload --config /etc/caddy/Caddyfile`
6. Open `https://<PUBLIC_HOST>`.

## Update

`git pull && docker compose --env-file deploy/.env.deploy up -d --build`, then
`docker image prune -f --filter label=com.docker.compose.project=tajma3t` to free disk.

## Reset the demo data

`docker compose --env-file deploy/.env.deploy down`, `docker volume rm tajma3t_data`, then `up -d`.
