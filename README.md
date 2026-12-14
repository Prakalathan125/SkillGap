# SkillGap (CurricuLens)

Compares a curriculum against industry role expectations and shows the skill gaps.

- **Institution page** (`/`): upload or paste a curriculum and a role description, then run the gap analysis.
- **Student page** (`/student`): student-facing analysis and suggestions.

## Tech stack

- Backend: Node.js, Express, Mongoose
- Frontend: plain HTML/CSS/JS served by the backend
- Database: MongoDB

## Run locally

Needs Node.js and a running MongoDB.

```bash
cd backend
npm install
npm start
```

Then open http://localhost:3000.

### Configuration

| Variable      | Default                                   |
|---------------|-------------------------------------------|
| `PORT`        | `3000` (tries the next port if busy)      |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/curriculens`   |

Sample inputs are in `frontend/sample/`.
