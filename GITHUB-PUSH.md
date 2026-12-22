# Push this build to a fresh Larpathon GitHub repository

The event requires a new public GitHub repo created during the permitted sprint window. Create the empty public repository in your own GitHub account after the kickoff. Do not initialise it with a README, licence or .gitignore on GitHub; this folder already contains those files.

From this extracted `focus-fray` folder, run:

```bash
git init
git add .
git status   # confirm .env is NOT listed
git commit -m "Build FOCUS FRAY playable AI game"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-NEW-REPO.git
git push -u origin main
```

If Git asks for an identity, configure your own name and email first:

```bash
git config user.name "Your Name"
git config user.email "you@example.com"
```

Verify the commit timestamp:

```bash
git log --format=fuller -1
```

Never add `.env` or paste an API key into a source file. The repository should contain `.env.example`, not `.env`.
