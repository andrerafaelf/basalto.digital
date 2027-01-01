# basalto.digital

The site of Basalto Digital, in Portuguese (`/`) and English (`/en/`). SvelteKit writes it out as plain files in `build/`, and `server.mjs`, which has no dependencies, serves them from memory.

```sh
npm run dev
npm test                # unit tests
npm run e2e             # in Edge, Firefox and WebKit
npm run build && npm run test:server
npm run check:launch    # names anything still missing before it can be published
npm start               # http://127.0.0.1:4300, shows the coming soon page unless SITE_ALLOW_IPS is *
```

Contact and legal details are in `src/lib/site.ts`. The Google PageSpeed key goes in `.env` locally and in the repo variable `VITE_PSI_KEY` for deploys.

## Who sees the full site

Until launch, `server.mjs` gives the full site only to the addresses in `SITE_ALLOW_IPS`. Everyone else gets the coming soon page in `teaser/`, and a 404 for anything that belongs to the full site. It is a repo **secret**, because this repo's logs are public, so GitHub won't show its value again. It takes comma-separated IPv4 or IPv6 addresses or ranges:

```sh
gh secret set SITE_ALLOW_IPS      # asks for the list
gh workflow run deploy.yml        # the change only counts after a deploy
```

To launch, set it to `*` and deploy. The deploy then fails until every legal detail in `src/lib/site.ts` is filled in. Without the secret, everyone gets the coming soon page.

## Hosting

The site runs on the VPS shared with Vexara, Treble Quest, the portfolio, K'ART and Bisca. Vexara's nginx container (`vx-nginx`) owns ports 80 and 443 and proxies to the `basalto` systemd unit on the docker0 gateway, `172.17.0.1:8791`. The server block lives in the **vexara** repo, in `deploy/nginx/basalto.conf.template`.

Every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which tests, builds and packages the site, then runs [`deploy/deploy.sh`](deploy/deploy.sh) on the VPS. The script puts the build in `/opt/basalto/releases/<sha>`, repoints `current` and restarts the service. It only touches what is named basalto.

First-time order:

1. DNS: `A @` and `A www` point to the VPS.
2. Repo secrets `VPS_HOST`, `VPS_USER` and `VPS_SSH_KEY` (its own key in the deploy user's `authorized_keys`), and the repo variable `DEPLOY_ENABLED` set to `true`.
3. Deploy this repo. It starts the service, issues the certificate and warns that nginx isn't routing yet.
4. Deploy Vexara (Actions > CI/CD > Run workflow, `rebuild_all` off). It renders `basalto.conf` now that the certificate exists.

Set `DEPLOY_ENABLED` to anything else to pause deploys.

Roll back on the VPS:

```sh
ls -lt /opt/basalto/releases
ln -sfn /opt/basalto/releases/<release> /opt/basalto/current
sudo systemctl restart basalto
```

## Credits

Photo: [Nmnogueira](https://commons.wikimedia.org/wiki/File:BasaltColumns_PortoSanto.JPG), CC BY-SA 3.0. Typeface: [Archivo](https://github.com/Omnibus-Type/Archivo), SIL Open Font License 1.1. Terrain: [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
