---
name: youtube-search
description: Search YouTube for the best videos on a specific topic in a specific language. Returns a curated list with title, channel, link, and reasoning. Trigger when user wants to discover YouTube videos on any topic.
origin: ECC
tags: [video-search, youtube, learning, research, content-discovery]
trigger: |
  /youtube-search
  When user wants to:
  - "Recommend videos about X"
  - "Find the best YouTube content on Y"
  - "Learn Z from YouTube"
  - "What are good videos about W?"
  - "Search YouTube for..."
  - "Find videos in Portuguese/English/etc"
  - "Best channels for learning about..."
cost: "Free (uses available web search tools)"
when-to-use: "User wants curated YouTube recommendations, video learning resources, or video research on a specific topic"
---

# YouTube Video Search Skill

## What This Skill Does

Searches YouTube for **high-quality videos** on a topic, returns a **curated list** (5-10 videos) with:
- Video title
- Channel name
- YouTube link
- Why it's worth watching (specific, not generic)

**Difference from raw YouTube search:**
- ❌ Raw YouTube: "50 results, many low-quality, outdated"
- ✅ This skill: "5 best videos, explained, prioritized by quality/recency/relevance"

---

## TRIGGER WHEN

✅ User asks for video recommendations (any topic, any language)  
✅ User wants to learn something via video  
✅ User looking for "best channels" or "top videos"  
✅ Even if they don't say "YouTube" — they say "show me videos about X"  

## SKIP WHEN

❌ User wants to **download** videos or bypass YouTube restrictions  
❌ User wants **full course walkthroughs** (use appropriate course skill)  
❌ Task needs **YouTube automation** (use `browser-qa` instead)  
❌ User is looking for music videos or entertainment-only (not learning-focused)  

---

## How It Works (5 Steps)

### Step 1: Extract Parameters

From the user's message, identify:
- **Topic**: What to search for
- **Language**: Desired language (default: conversation language)
- **Context**: Beginner/advanced? Practical/theoretical? Specific channel?
- **Goal**: Quick intro or deep dive?

**Example:**
- User: "me recomenda videos de machine learning pra iniciantes em português"
- Topic: Machine Learning
- Language: Portuguese
- Context: Beginners
- Goal: Foundation building

### Step 2: Construct Search Queries

Create 2-3 different search angles:
```
Query 1: site:youtube.com "machine learning" iniciantes português 2024
Query 2: site:youtube.com machine learning tutorial português para iniciantes
Query 3: melhores vídeos youtube machine learning português (freeform)
```

Use exact phrases for common terms, variations for coverage.

### Step 3: Execute Searches

Use WebSearch to find videos. Evaluate each result on:
- **Relevance**: Covers the actual topic requested
- **Quality**: View count, subscriber count, engagement
- **Recency**: Recent (within 2 years), unless material is classic
- **Channel credibility**: Specialist channel > generic channel

### Step 4: Curate the List

Select **5-10 videos** that:
- Represent **different angles** (if multiple exist)
- Cover **different skill levels** (beginner-friendly + advanced options)
- Come from **different channels** (diversity)
- Have **high quality signals** (views, channel reputation)

Eliminate:
- Duplicates (same content, different upload)
- Outdated material (unless explicitly a classic)
- Off-topic or tangentially related

### Step 5: Format & Present

Return structured list with:
```
## 🎬 Best Videos about [TOPIC] in [LANGUAGE]

1. **[Video Title]**
   📺 Channel: [Channel Name]
   🔗 [YouTube link]
   💡 Why watch: [Specific reason, not generic]
   ⏱️ Duration: X minutes (optional)

2. [Next video...]

---
💡 **Watch order suggestion**: [Recommended sequence if relevant]
```

---

## Quality Standards

✅ **Do:**
- Verify links are real and clickable
- Always cite the channel name (exact name from YouTube)
- Explain specifically what makes each video worth watching
- Note video recency if relevant
- Include view count or upload date for context
- Mention if videos form a series or playlist

❌ **Don't:**
- Invent video titles or channels
- Use generic reasons ("good explanation")
- Present personal opinion as fact ("this is the best")
- Return videos you didn't actually find
- Omit channel names
- Mix entertainment videos with educational ones without noting difference

---

## Examples

### Example 1: Beginner Learning

**User**: "me indica vídeos de Python para iniciantes em português"

**Skill returns:**
```
## 🎬 Melhores vídeos de Python para Iniciantes em Português

1. **Python Completo - Lógica de Programação**
   📺 Canal: Didática Tech
   🔗 https://youtube.com/watch?v=...
   💡 Cobertura completa: variáveis, loops, funções. Exemplos práticos com exercícios.
   ⏱️ 6h 45min (série de 45 vídeos)

2. **Python do Zero - Programação Dinâmica**
   📺 Canal: Programação Dinâmica
   🔗 https://youtube.com/watch?v=...
   💡 Foco em lógica matemática. Ideal se você quer entender o "por quê" por trás dos conceitos.
   ⏱️ 4h

[... mais 4-5 vídeos ...]

---
💡 **Sugestão de ordem**: Assista Didática Tech primeiro (fundamentos), depois Programação Dinâmica (profundidade).
```

### Example 2: Advanced Topic

**User**: "Best videos about Kubernetes in English"

**Skill returns:**
```
## 🎬 Best Kubernetes Videos in English

1. **Kubernetes in 100 Seconds**
   📺 Channel: Fireship
   🔗 https://youtube.com/watch?v=...
   💡 Quick overview if you're completely new. Fast-paced, entertaining, accurate.
   ⏱️ 2 min

2. **Kubernetes Tutorial for Beginners [FULL COURSE]**
   📺 Channel: TechWorld with Nana
   🔗 https://youtube.com/watch?v=...
   💡 Comprehensive: pods, services, deployments, ConfigMaps. Hands-on demos.
   ⏱️ 4h

3. **Kubernetes Architecture Explained**
   📺 Channel: DevOps Toolkit
   🔗 https://youtube.com/watch?v=...
   💡 Deep dive: control plane, etcd, kubelet, API server. For understanding design.
   ⏱️ 1h 30min

[... more videos ...]

---
💡 **Watch order**: Fireship (quick mental model) → TechWorld (hands-on) → DevOps Toolkit (architecture).
```

### Example 3: Niche Topic

**User**: "Vídeos sobre data visualization em Python"

**Skill returns**:
```
## 🎬 Melhores vídeos de Data Visualization em Python

1. **Matplotlib & Seaborn Tutorial - Data Visualization in Python**
   📺 Canal: Data School
   🔗 https://youtube.com/watch?v=...
   💡 Cobertura prática: scatter plots, histogramas, heatmaps. Código em Jupyter notebooks.
   ⏱️ 8h (playlist)

2. **Interactive Visualizations with Plotly in Python**
   📺 Canal: Alex The Analyst
   🔗 https://youtube.com/watch?v=...
   💡 Foco em gráficos interativos para dashboards. Menos detalhado, mais prático.
   ⏱️ 45 min

[... more ...]
```

---

## Handling Edge Cases

### "I didn't find good videos"

Be honest:
```
I found 3 videos, but none were ideal for [reason]. 

Suggestions:
- Try broader search: "Python" instead of "Python decorators"
- Try different language if available
- Try related topic: "Functional Programming" to understand decorators
```

### "All videos are outdated"

Flag it explicitly:
```
Best available (2022): [video]

⚠️ This topic hasn't had recent quality uploads. Consider:
- Reading [blog/docs] instead
- Asking on [community] for current resources
```

### "Videos are in wrong language"

Clarify:
```
I found these in English, but not many in [requested language]. 

Options:
1. Watch English videos with subtitles
2. Search in [alternative language]
3. Try written resources instead
```

---

## Output Contract

When this skill completes, you receive:

✅ **Curated list** (5-10 videos max)  
✅ **Real links** (verified YouTube URLs)  
✅ **Specific reasoning** (not generic praise)  
✅ **Watch order** (if relevant)  
✅ **Channel names** (exact, from YouTube)  
✅ **Duration** (if available)  
✅ **Honesty** (if not enough quality videos found)  

---

## Related Skills

- `deep-research` — Full multi-source research (includes videos + articles + papers)
- `web-search` → actually `browser-agent` — Web research beyond YouTube

---

**Version**: v2 (fixed)  
**Last Updated**: 2026-06-07  
**Status**: Production-ready

Previous issue (v1): Missing frontmatter fields (trigger, tags, cost, when-to-use). Trigger phrases were buried in description. Fixed in v2 with complete metadata structure.
