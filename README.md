# Palette Zen website

Bilingual static site for https://www.palette-zen.com/.

The site root is the deployment output. The Cloudflare Pages deployment must include `_worker.js`, `_headers`, and `_redirects`. Keep production configuration and secrets in Cloudflare.

For an existing Direct Upload project, deploy the reviewed output using `wrangler pages deploy <output-directory> --project-name <project>`. A GitHub Actions workflow can run the same command after merging to the production branch. Configure the project name and account ID as GitHub Actions variables and the scoped Cloudflare API token as a GitHub Actions secret.
