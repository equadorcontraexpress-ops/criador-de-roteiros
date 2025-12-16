# Dependency Audit & Management Guide

## Current Status

**Repository Status:** Empty (no dependencies currently installed)
**Audit Date:** 2025-12-16
**Project:** criador-de-roteiros (Screenplay Creator)

---

## Executive Summary

This repository currently has no dependencies. This document provides best practices and recommendations for dependency management as you build your screenplay creation application.

---

## Recommended Dependency Management Practices

### 1. Security Best Practices

#### Regular Audits
- **Run security audits before every release**
- **Tools to use:**
  - **npm:** `npm audit` (for Node.js projects)
  - **Python:** `pip-audit` or `safety check`
  - **Ruby:** `bundle audit`
  - **GitHub:** Enable Dependabot security alerts
  - **Snyk:** Free for open-source projects

#### Automated Monitoring
```yaml
# Example: GitHub Actions workflow for dependency audits
name: Dependency Audit
on:
  schedule:
    - cron: '0 0 * * 1'  # Weekly on Monday
  pull_request:
  push:
    branches: [main]

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run security audit
        run: npm audit --production
```

### 2. Keeping Dependencies Up-to-Date

#### Update Strategy
- **Patch updates (1.0.x):** Apply immediately (bug fixes)
- **Minor updates (1.x.0):** Review and test, apply monthly
- **Major updates (x.0.0):** Plan carefully, may have breaking changes

#### Tools
- **npm-check-updates:** `npx npm-check-updates -u`
- **Dependabot:** Automatic PR creation for updates
- **Renovate:** Advanced dependency update automation

### 3. Avoiding Dependency Bloat

#### Before Adding Any Dependency, Ask:
1. **Do I really need this?** Can I write this functionality myself in <100 lines?
2. **Is it actively maintained?** Check last commit date and issue response time
3. **How many subdependencies does it have?** Use `npm ls <package>` to check
4. **What's the bundle size impact?** Use bundlephobia.com for JavaScript packages
5. **Are there lighter alternatives?** Research before committing

#### Red Flags
- ❌ Package hasn't been updated in 2+ years
- ❌ Package has 50+ open issues with no maintainer response
- ❌ Package has excessive subdependencies for simple functionality
- ❌ Package has known security vulnerabilities with no fix
- ❌ Multiple packages doing the same thing

### 4. Dependency Pinning vs. Ranges

#### Recommended Approach
```json
{
  "dependencies": {
    "critical-lib": "2.1.4",           // Pin exact version for critical deps
    "ui-framework": "^5.2.0",          // Allow minor/patch updates for stable deps
    "dev-tool": "~3.1.0"               // Allow only patch updates
  },
  "devDependencies": {
    "test-framework": "^10.0.0"        // More relaxed for dev dependencies
  }
}
```

#### Lock Files
- **Always commit:** `package-lock.json`, `yarn.lock`, `Gemfile.lock`, `requirements.txt`
- **Ensures reproducible builds** across environments

---

## Recommended Dependencies for Screenplay Creator Project

Based on the project name "criador-de-roteiros", here are recommended dependency categories:

### Core Functionality (Choose Based on Your Stack)

#### Frontend (Web Application)
```json
{
  "dependencies": {
    "react": "^18.3.1",              // UI framework (or Vue/Svelte)
    "react-dom": "^18.3.1",
    "typescript": "^5.7.2"           // Type safety
  },
  "devDependencies": {
    "vite": "^6.0.1",                // Build tool (lightweight alternative to webpack)
    "vitest": "^2.1.8"               // Testing framework
  }
}
```

#### Backend (API/Server)
```json
{
  "dependencies": {
    "express": "^4.21.2",            // OR fastify (lighter, faster)
    "zod": "^3.24.1"                 // Schema validation (no deps, tree-shakeable)
  }
}
```

#### Desktop Application
```json
{
  "dependencies": {
    "electron": "^33.2.1"            // OR tauri (lighter alternative)
  }
}
```

### Document Processing
```json
{
  "dependencies": {
    "pdfkit": "^0.15.0",             // PDF generation (lightweight)
    // AVOID: "pdf-lib" if you only need generation, not editing
    "marked": "^15.0.6"              // Markdown parsing (if needed, lightweight)
    // AVOID: "showdown", "remarkable" (heavier alternatives)
  }
}
```

### Database (If Needed)
```json
{
  "dependencies": {
    "better-sqlite3": "^11.7.0",     // Embedded database (no server needed)
    // OR
    "drizzle-orm": "^0.36.4",        // Lightweight ORM
    // AVOID: "typeorm" (heavy), "sequelize" (bloated)
  }
}
```

### Text Editor Components
```json
{
  "dependencies": {
    "lexical": "^0.22.0",            // Facebook's lightweight editor
    // OR
    "slate": "^0.112.0",             // Customizable rich text editor
    // AVOID: "draft-js" (unmaintained), "quill" (heavier)
  }
}
```

---

## Common Dependencies to AVOID

### ❌ Moment.js
**Why:** 288KB, unmaintained since 2020
**Use instead:** `date-fns` (2KB per function, tree-shakeable) or native `Intl.DateTimeFormat`

### ❌ Lodash (full bundle)
**Why:** 71KB for functions you might not need
**Use instead:** `lodash-es` with tree-shaking, or native ES6+ methods

### ❌ Request
**Why:** Deprecated, 1.5MB
**Use instead:** `node-fetch`, `axios`, or native `fetch`

### ❌ jQuery
**Why:** 30KB, unnecessary with modern frameworks
**Use instead:** Native DOM APIs or framework-specific solutions

### ❌ Left-pad situation
**Why:** Tiny packages that do what 1 line of code does
**Use instead:** Write it yourself

---

## Audit Checklist

### Before Every Release
- [ ] Run `npm audit --production` (or equivalent)
- [ ] Check for outdated packages: `npm outdated`
- [ ] Review and update critical security vulnerabilities
- [ ] Test after updating dependencies
- [ ] Check bundle size: `npm run build && ls -lh dist/`
- [ ] Verify no unused dependencies: `npx depcheck`

### Monthly Maintenance
- [ ] Review Dependabot/Renovate PRs
- [ ] Update minor versions of active dependencies
- [ ] Remove unused dependencies
- [ ] Check for abandoned packages (no commits in 1+ year)

### Quarterly Review
- [ ] Major version updates for key dependencies
- [ ] Evaluate if dependencies can be replaced with native solutions
- [ ] Review and update this audit document

---

## Tools & Scripts

### Package Analysis
```bash
# Find unused dependencies
npx depcheck

# Analyze bundle size
npx vite-bundle-visualizer
# OR for webpack
npx webpack-bundle-analyzer

# Check package size before installing
npx bundlephobia <package-name>

# List all dependencies (including transitive)
npm ls --all

# Find duplicate packages
npm dedupe
```

### Security Scanning
```bash
# Node.js
npm audit
npm audit fix  # Auto-fix non-breaking changes

# Python
pip install pip-audit
pip-audit

# Ruby
bundle audit check --update
```

### Update Management
```bash
# Check for updates
npm outdated

# Interactive update tool
npx npm-check-updates -i

# Update all to latest (careful!)
npx npm-check-updates -u && npm install
```

---

## Metrics to Track

### Current Metrics
- **Total Dependencies:** 0
- **Dev Dependencies:** 0
- **Total Package Size:** 0 KB
- **Security Vulnerabilities:** 0
- **Outdated Packages:** 0
- **Packages 2+ years old:** 0

### Target Metrics (As Project Grows)
- **Security Vulnerabilities:** 0 high/critical
- **Outdated Packages:** <10% more than 6 months old
- **Unused Dependencies:** 0
- **Bundle Size (Frontend):** <500 KB gzipped
- **Node Modules Size:** <200 MB

---

## Resources

- [Snyk Advisor](https://snyk.io/advisor/) - Package health scores
- [npm trends](https://npmtrends.com/) - Compare package popularity
- [Bundlephobia](https://bundlephobia.com/) - Package size analysis
- [Socket.dev](https://socket.dev/) - Supply chain security
- [OpenSSF Scorecard](https://securityscorecards.dev/) - Security metrics for open source

---

## Next Steps

1. **Initialize your project** with a `package.json` or appropriate dependency file
2. **Set up Dependabot** in GitHub repository settings
3. **Configure pre-commit hooks** to run security audits
4. **Document** why each dependency is needed in comments
5. **Re-run this audit** after adding dependencies

---

## Contact & Updates

This audit should be reviewed and updated:
- After adding/removing dependencies
- Monthly for active development
- Quarterly for maintenance mode

Last Updated: 2025-12-16
