# Another Job Aggregator

ETL for job-board listings. Each board is an adapter. GitHub Actions runs the fetch. Notion stores the rows. A small UI reads that database.

The data set is a job search. The part worth reading is the pipeline: fetch, normalize, and keep one row per offer.

If I wrote to you, there's a good chance it is thanks to this !

## How it works

Architecture is a simple **ETL** pattern:

<p align="center">
  <img src="https://github.com/user-attachments/assets/e997fa7b-d40e-4ee0-87f2-a77f089ec7f8" alt="Architecture ETL" width="100%" />
</p>

* **Computation:** Meant to be done in GitHub Actions. Simple, and free minutes are way enough.
* **Storage:** Stored in a Notion DB — easy, free, and flexible.
* **Adapters:** Includes versatile adapters for different categories of data sources (building a new one requires implementing a specific adapter).

### Custom HMI
Crawling the Notion DB directly was unpleasant, so I built a little HMI inspired by *Among Us*. More fun — one shouldn't underestimate morale!

<p align="center">
  <img src="https://github.com/user-attachments/assets/56d9225d-4b55-4041-b395-063efc5b8b8d" alt="job offers" width="49%" />
  <img src="https://github.com/user-attachments/assets/7015e874-311a-468f-9b7f-d2bc5d49360d" alt="selected jobs" width="49%" />
</p>

---

## 🚀 Quick Start

### Prerequisites

* [Node.js](https://nodejs.org/) (v18+ recommended)
* `npm`, `pnpm`, or `yarn`

### Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/U-Louis/another-job-aggregator.git
   cd another-job-aggregator
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env` file in the root directory (or copy from `.env.example`):
   ```env
   # Add your environment variables here
   PORT=3000
   ```

4. **Setup Configs:**
   Setup your own config files (one for each search).

5. **Run Review:**
   ```bash
   npm run review
   ```

### Dispatch a dry run

```bash
gh run list --workflow=aggregate.yml
```
