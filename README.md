# AgroAid

Crop, soil and yield tools for Indian farms. Enter your readings and get an answer in plain words.

![Home page](screenshots/home.jpg)

| Find a crop | Look up yields | Field weather |
|---|---|---|
| ![Crop page](screenshots/crop.jpg) | ![Yield page](screenshots/yield.jpg) | ![Weather page](screenshots/weather.jpg) |

## What it does

| Page | What you get | Based on |
|---|---|---|
| `/crop` | The best of 22 crops for seven readings, and how your field compares with fields that grew it | Random forest, 2,200 readings, 99.5% correct in cross-validation |
| `/soil` | A fertility grade, a rating for each of 12 lab values, and what to add | Random forest, 880 soil tests, 90% correct (64% balanced: the "highly fertile" class has only 39 samples), plus soil health card limits |
| `/yield` | Past yields by district, crop and season, compared with the state and India | 131,193 district records, median error 15% on held-out records |
| `/yield`, What-if planner | The effect of rain, fertiliser and irrigation | Linear regression on a synthetic dataset, R² 0.91 |
| `/stress` | A plant stress level and the one change that helps most | Random forest, 1,200 sensor readings from ten plants |
| `/weather` | A 7-day forecast and the best hours to spray | [Open-Meteo](https://open-meteo.com/), no API key needed |
| `/forum` | Worked questions and your own notes | Saved in your browser only |
| AgroBot | Farming answers in chat | Gemini when `app.py` is running with a key, a short offline guide otherwise |

The models run in the browser, so the site works without a server.

## Run it

```bash
cd frontend
npm install
npm run dev
```

Open the address it prints (usually http://localhost:5173).

### Turn on Gemini for AgroBot (optional)

```bash
pip install -r requirements.txt
```

Set `GEMINI_API_KEY` in your terminal, then run `python app.py`. The dev server passes chat messages to it on port 5500. After `npm run build` in `frontend/`, `app.py` also serves the finished site at http://127.0.0.1:5500.

### Rebuild the models

```bash
pip install -r ml/requirements.txt
python ml/export_models.py
```

This trains on the datasets in `Models/` and writes `frontend/public/models/*.json`.

## Where things are

- `frontend/`: the React app (Vite, plain CSS)
- `app.py`: chat endpoint and production server (Flask)
- `ml/export_models.py`: trains and exports the models
- `Models/`: datasets and notebooks
- `index.html`, `pages/`, `js/`, `css/`, `assets/`, `Form/`, `Weather-Dashboard/`, `AgroAid_Chatbot/`, `api/`, `mlmodelflask.py`: the first version, kept as an archive

🤝 Project Credits: 
* **Team:** This project was developed as a collaborative group effort.
* **My Contribution:** Frontend development, Modern React UI/UX design & precision agronomy workflows.
* **Note:** This repository is a personal portfolio archive.

