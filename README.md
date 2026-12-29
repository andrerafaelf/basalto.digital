# basalto.digital

The "coming soon" page of Basalto Digital, in Portuguese (`/`) and English (`/en/`). Black sand forms Madeira, then writes the word "breve" or "soon", with one orange grain as the full stop.

Below it, "O meu site está bom?" (`public/checker.js`) asks Google PageSpeed to test an address. Its key comes from the repo variable `VITE_PSI_KEY` at deploy time; without one the section stays hidden.

No dependencies and no build step: `public/` is the site, `server.mjs` serves it from memory.

```sh
npm start    # http://127.0.0.1:4300
npm test
```

## Hosting

The site runs on the VPS shared with Vexara, Treble Quest, the portfolio, K'ART and Bisca. Vexara's nginx container (`vx-nginx`) owns ports 80 and 443 and proxies to the `basalto` systemd unit on the docker0 gateway, `172.17.0.1:8791`. The server block lives in the **vexara** repo, in `deploy/nginx/basalto.conf.template`.

Every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which tests and packages the site, then runs [`deploy/deploy.sh`](deploy/deploy.sh) on the VPS. The script puts the build in `/opt/basalto/releases/<sha>`, repoints `current` and restarts the service. It only touches what is named basalto.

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

Typeface: [Archivo](https://github.com/Omnibus-Type/Archivo), SIL Open Font License 1.1. Terrain: [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
