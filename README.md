# 🧠 CrateMind

**Push. Learn. Adapt. Conquer.**

A playful 3D Sokoban playground where you can explore **Reinforcement Learning** by watching AI agents learn, make mistakes, and solve puzzles.

![CrateMind](docs/images/cratemind.png)

## 🎮 Explore, experiment, and learn

CrateMind turns reinforcement learning into something you can see and play with.

- 🧩 **Solve puzzles** — Explore 10 progressively challenging 3D Sokoban levels.
- 🤖 **Train agents** — Experiment with Q-learning, SARSA, and a browser-based DQN.
- ⚡ **Watch learning happen** — Run animated or fast training and replay learned policies.
- 📊 **Understand the results** — Explore rewards, Q-values, success rates, deadlocks, and training metrics.
- 👻 **Meet your companion** — Learn alongside a little 3D ghost.
- 🌗 **Make it yours** — Responsive interface with light, dark, and system themes.

No prior reinforcement-learning experience needed. Just jump in and experiment!

## 🚀 Get started

**Requirements:** Node.js 22+ and npm.

```bash
# Clone the project
git clone https://github.com/dasdebjeet/CrateMind.git
cd CrateMind

# Install dependencies
npm install

# Start the development server
npm run dev
```

Open the local URL printed in your terminal and start playing.

## 🧪 Development

Run the tests and production build:

```bash
npm test
npm run build
```

## 📁 Project structure

```text
CrateMind/
├── .github/
│   ├── scripts/          # Release/version automation
│   └── workflows/        # CI and deployment workflows
├── docs/
│   ├── images/           # README and project images
│   ├── BEGINNER_GUIDE.md
│   ├── DQN_DESIGN.md
│   ├── AGENT_EVALUATION.md
│   └── TROUBLESHOOTING.md
├── src/
│   ├── game/             # Sokoban environment and game logic
│   ├── rl/               # Reinforcement-learning algorithms
│   ├── test/             # Test setup and utilities
│   ├── App.tsx            # Main application
│   ├── main.tsx           # Application entry point
│   └── styles.css         # Global styles
├── index.html
├── package.json
├── vite.config.ts
└── README.md
```

## 🛠️ Built with

React · TypeScript · Vite · Three.js · React Three Fiber · Zustand · TensorFlow.js · Recharts · Vitest

## 📚 Want to learn more?

- [Beginner Guide](docs/BEGINNER_GUIDE.md)
- [DQN Design](docs/DQN_DESIGN.md)
- [Agent Evaluation](docs/AGENT_EVALUATION.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Changelog](CHANGELOG.md)

---

**Have fun, experiment freely, and let your agents learn!** 👾
