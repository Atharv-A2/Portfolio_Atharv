/*
 * Ubuntu-style terminal. Every command is a function in this file: nothing is
 * evaluated or sent anywhere. Its "files" are read from the page's own markup, so
 * editing index.html updates the terminal too. Output only ever uses textContent.
 */
(() => {
  const byId = (id) => document.getElementById(id);
  const win = byId("ut-window");
  const launcher = byId("ut-launcher");
  const titlebar = byId("ut-titlebar");
  const screen = byId("ut-screen");
  const output = byId("ut-output");
  const form = byId("ut-form");
  const input = byId("ut-input");
  const promptLabel = byId("ut-prompt");
  if (!win || !launcher || !form) return;

  const HOME = "/home/atharv";
  const text = (element) => (element ? element.textContent.replace(/\s+/g, " ").trim() : "");
  const texts = (root, selector) => Array.from(root.querySelectorAll(selector), text);

  /* ---------- Content, read from the page ---------- */

  const projects = Array.from(document.querySelectorAll(".project-card"), (card) => ({
    slug: card.dataset.slug,
    name: text(card.querySelector(".project-name")),
    kind: text(card.querySelector(".project-kind")),
    description: text(card.querySelector(".project-desc")),
    tags: texts(card, ".tag-item"),
    links: Array.from(card.querySelectorAll(".project-link"), (link) => ({
      label: link.dataset.kind,
      url: link.href,
    })),
  }));

  const skills = Array.from(document.querySelectorAll(".skill-category"), (category) => ({
    name: category.dataset.name,
    items: texts(category, ".tag-item"),
  }));

  const contacts = Array.from(document.querySelectorAll("#contact-list > div"), (row) => ({
    label: text(row.querySelector("dt")),
    value: text(row.querySelector("dd")),
    url: row.querySelector("a")?.href,
  })).concat(
    Array.from(document.querySelectorAll(".social-links .social-link"), (link) => ({
      label: link.dataset.tooltip,
      value: link.href,
      url: link.href,
    })),
  );

  const certifications = Array.from(document.querySelectorAll("#certifications li"), (item) => ({
    name: text(item),
    url: item.querySelector("a")?.href,
  }));
  const certificationLinks = Array.from(document.querySelectorAll(".cert-link"), (link) => ({
    label: text(link),
    url: link.href,
  }));
  const resumeUrl = byId("resume-link")?.href;
  const sections = Array.from(document.querySelectorAll("main section[id]"), (section) => section.id);

  /* ---------- Output helpers ---------- */

  const span = (content, className) => {
    const element = document.createElement("span");
    if (className) element.className = className;
    element.textContent = content;
    return element;
  };

  const anchor = (label, url) => {
    const element = document.createElement("a");
    element.href = url;
    element.textContent = label;
    if (!url.startsWith("mailto:") && !url.startsWith("tel:")) {
      element.target = "_blank";
      element.rel = "noopener noreferrer";
    }
    return element;
  };

  const print = (...parts) => {
    const line = document.createElement("div");
    line.append(...parts);
    if (!line.textContent) line.textContent = "\n";
    output.append(line);
  };

  const error = (message) => print(span("✖ ", "ut-bad"), span(message, "ut-error"));

  /* Formatting blocks: heading, "label  value" row, coloured tags, status messages. */
  const heading = (title, note = "") => {
    print(span(title, "ut-heading"), note && span(`  ${note}`, "ut-dim"));
    output.lastChild.classList.add("ut-block");
  };

  const row = (label, ...value) => {
    const cell = document.createElement("span");
    cell.append(...value);
    print(typeof label === "string" ? span(label, "ut-key") : label, " ", cell);
    output.lastChild.classList.add("ut-row");
  };

  const spaced = (nodes) => nodes.flatMap((node, index) => (index ? [" ", node] : [node]));
  const tagList = (tags, className = "") => spaced(tags.map((tag) => span(tag, `ut-tag ${className}`)));
  const success = (...parts) => print(span("✔ ", "ut-ok"), ...parts);
  const hint = (...parts) => {
    print(span("→ ", "ut-accent"), ...parts);
    output.lastChild.classList.add("ut-hint");
  };

  const LINK_LABELS = { code: "GitHub", live: "Live demo", video: "Video", view: "Image" };
  const linkList = (links) =>
    spaced(links.map(({ label, url }) => anchor(`${LINK_LABELS[label] ?? label} ↗`, url)));

  const printAbout = () => {
    heading("About me");
    texts(document, ".intro-line, .intro-meta > span").forEach((line) => print(line));
  };

  const printSkills = () => {
    heading("Skills");
    skills.forEach(({ name, items }, index) =>
      row(span(`${name}/`, "ut-dir"), ...tagList(items, `ut-tone-${index % 5}`)),
    );
  };

  const printContacts = () => {
    heading("Contact");
    contacts.forEach(({ label, value, url }) => row(label, url ? anchor(value, url) : value));
    hint("Or type ", span("goto contact", "ut-cmd"), " to send me a message.");
  };

  const printTimeline = (title, id) => {
    heading(title);
    document.querySelectorAll(`#${id} .timeline-item`).forEach((item) => {
      print(
        span("● ", "ut-ok"),
        span(text(item.querySelector("h4")), "ut-strong"),
        span(" @ ", "ut-dim"),
        span(text(item.querySelector(".timeline-org")), "ut-accent"),
      );
      output.lastChild.classList.add("ut-block");

      const detail = (...parts) => {
        print(...parts);
        output.lastChild.classList.add("ut-indent");
      };
      detail(span(text(item.querySelector(".timeline-date")), "ut-date"));
      const entries = item.querySelectorAll("li");
      entries.forEach((entry) => {
        const period = text(entry.querySelector("strong"));
        detail(span("- ", "ut-dim"), span(period, "ut-date"), text(entry).slice(period.length));
      });
      const summary = text(item.querySelector(".timeline-text"));
      if (!entries.length && summary) detail(summary);
    });
  };

  const printCertifications = () => {
    heading("Certifications");
    certifications.forEach(({ name, url }) => success(url ? anchor(name, url) : name));
    certificationLinks.forEach(({ label, url }) => hint(anchor(`${label} ↗`, url)));
  };

  const printProjects = () => {
    heading("Projects", `${projects.length} total`);
    projects.forEach(({ slug, kind, links }) =>
      row(span(slug, "ut-cmd"), span(kind), "  ", ...linkList(links)),
    );
    hint("Details: ", span("cat projects/photobomb.md", "ut-cmd"), "  Open: ", span("open photobomb", "ut-cmd"));
  };

  const printProject = (project) => {
    heading(project.name, project.kind);
    print(project.description);
    row("Stack", ...tagList(project.tags, "ut-tone-1"));
    project.links.forEach(({ label, url }) => row(LINK_LABELS[label] ?? label, anchor(url, url)));
    if (!project.links.length) row("Link", span("Not public yet", "ut-dim"));
  };

  /* ---------- Virtual file system: Map = directory, function = file ---------- */

  const home = new Map([
    [
      "projects",
      new Map(projects.map((project) => [`${project.slug}.md`, () => printProject(project)])),
    ],
    ["about.txt", printAbout],
    ["certifications.txt", printCertifications],
    ["contact.txt", printContacts],
    ["education.txt", () => printTimeline("Education", "education")],
    ["experience.txt", () => printTimeline("Experience", "experience")],
    ["resume.pdf", () => hint("That's a PDF. Type ", span("resume", "ut-cmd"), " to open it.")],
    ["skills.txt", printSkills],
  ]);
  const root = new Map([["home", new Map([["atharv", home]])]]);

  let cwd = HOME;

  const resolvePath = (path = "") => {
    const expanded = path === "~" || path.startsWith("~/") ? HOME + path.slice(1) : path;
    const parts = (expanded.startsWith("/") ? expanded : `${cwd}/${expanded}`).split("/");
    const result = [];
    parts.forEach((part) => {
      if (part === "..") result.pop();
      else if (part && part !== ".") result.push(part);
    });
    return `/${result.join("/")}`;
  };

  const getNode = (path) =>
    path
      .split("/")
      .filter(Boolean)
      .reduce((node, part) => (node instanceof Map ? node.get(part) : undefined), root);

  const displayPath = (path) =>
    path === HOME || path.startsWith(`${HOME}/`) ? `~${path.slice(HOME.length)}` : path;

  const FILE_COLORS = { md: "ut-file-md", txt: "ut-file-txt", pdf: "ut-file-pdf" };
  const entryName = (name, node) =>
    node instanceof Map
      ? span(`${name}/`, "ut-dir")
      : span(name, FILE_COLORS[name.split(".").pop()]);

  /* ---------- Actions ---------- */

  const openUrl = (label, url) => {
    success("Opening ", anchor(label, url), " in a new tab");
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const goTo = (id) => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    byId(id).scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  const setTheme = (name) => {
    if (name === "ubuntu") document.documentElement.dataset.theme = name;
    else delete document.documentElement.dataset.theme;
    try {
      localStorage.setItem("theme", name);
    } catch {
      // Storage can be blocked; the theme then lasts for this visit only.
    }
  };

  let audio;
  const strum = () => {
    if (!window.AudioContext) return false;
    audio ??= new AudioContext();
    audio.resume();

    // Karplus-Strong plucked strings: an open G major chord, low to high.
    [98, 123.47, 146.83, 196, 246.94, 392].forEach((frequency, string) => {
      const { sampleRate } = audio;
      const buffer = audio.createBuffer(1, sampleRate * 2.5, sampleRate);
      const samples = buffer.getChannelData(0);
      const period = Math.round(sampleRate / frequency);
      for (let index = 0; index < samples.length; index += 1) {
        samples[index] =
          index <= period
            ? Math.random() * 2 - 1
            : 0.498 * (samples[index - period] + samples[index - period - 1]);
      }
      const source = audio.createBufferSource();
      const gain = audio.createGain();
      gain.gain.value = 0.12;
      source.buffer = buffer;
      source.connect(gain).connect(audio.destination);
      source.start(audio.currentTime + string * 0.06);
    });
    return true;
  };

  const findProject = (query) => {
    const name = query.toLowerCase().replace(/^.*\//, "").replace(/\.md$/, "");
    if (!name) return undefined;
    return (
      projects.find((project) => project.slug === name) ||
      projects.find((project) => project.slug.startsWith(name))
    );
  };

  /* ---------- Commands ---------- */

  const history = [];
  let historyIndex = 0;

  const commands = new Map();
  const command = (name, usage, summary, run, complete = () => []) =>
    commands.set(name, { usage, summary, run, complete });

  const pathOptions = (partial) => {
    const slash = partial.lastIndexOf("/") + 1;
    const base = partial.slice(0, slash);
    const node = getNode(resolvePath(base));
    if (!(node instanceof Map)) return [];
    return Array.from(node, ([name, child]) => `${base}${name}${child instanceof Map ? "/" : ""}`);
  };

  const printTree = (node, indent = "") => {
    const entries = Array.from(node);
    entries.forEach(([name, child], index) => {
      const last = index === entries.length - 1;
      print(span(`${indent}${last ? "└── " : "├── "}`, "ut-dim"), entryName(name, child));
      if (child instanceof Map) printTree(child, `${indent}${last ? "    " : "│   "}`);
    });
  };

  const HELP_GROUPS = [
    ["About me", ["about", "projects", "skills", "experience", "education", "certifications", "contact", "resume"]],
    ["Get around", ["open", "goto", "theme"]],
    ["Files", ["ls", "cd", "cat", "tree", "pwd"]],
    ["Shell", ["help", "whoami", "date", "echo", "history", "clear", "exit"]],
    ["Fun", ["neofetch", "play", "pacman", "sudo"]],
  ];

  command("help", "help", "show this list", () => {
    HELP_GROUPS.forEach(([title, names]) => {
      heading(title);
      names.forEach((name) => {
        const { usage, summary } = commands.get(name);
        const label = span(name, "ut-cmd");
        label.append(span(usage.slice(name.length), "ut-arg"));
        row(label, summary);
      });
    });
    hint(
      ...spaced([
        span("Tab", "ut-kbd"), "complete ",
        span("↑ ↓", "ut-kbd"), "history ",
        span("Ctrl+L", "ut-kbd"), "clear ",
        span("Esc", "ut-kbd"), "minimize",
      ]),
    );
  });
  command("about", "about", "who I am", printAbout);
  command("projects", "projects", "list my projects", printProjects);
  command("skills", "skills", "what I work with", printSkills);
  command("experience", "experience", "where I've worked", () => printTimeline("Experience", "experience"));
  command("education", "education", "where I've studied", () => printTimeline("Education", "education"));
  command("certifications", "certifications", "courses I've passed", printCertifications);
  command("contact", "contact", "how to reach me", printContacts);
  command("resume", "resume", "open my résumé", () => openUrl("résumé", resumeUrl));
  command(
    "open",
    "open <name>",
    "open a project or profile",
    ([name = ""]) => {
      if (!name) return error("usage: open <project>, e.g. open photobomb");
      if (/^resume(\.pdf)?$/i.test(name)) return openUrl("résumé", resumeUrl);
      const profile = contacts.find(({ label, url }) => url && label.toLowerCase() === name.toLowerCase());
      if (profile) {
        // mailto: and tel: must not go through window.open, which leaves a blank tab behind.
        if (!profile.url.startsWith("http")) return print(anchor(profile.value, profile.url));
        return openUrl(profile.label, profile.url);
      }
      const project = findProject(name);
      if (!project) return error(`open: ${name}: not found. Type 'projects' for the list.`);
      if (!project.links.length) return print(`${project.name} has no public link yet.`);
      return openUrl(project.name, project.links[0].url);
    },
    () => [...projects.map(({ slug }) => slug), ...contacts.filter(({ url }) => url).map(({ label }) => label.toLowerCase()), "resume"],
  );
  command(
    "goto",
    "goto <section>",
    "scroll the page",
    ([id]) => {
      if (!sections.includes(id)) return error(`usage: goto <${sections.join("|")}>`);
      goTo(id);
      return success("Scrolled to ", span(id, "ut-accent"));
    },
    () => sections,
  );
  command(
    "ls",
    "ls [dir]",
    "list files",
    (args) => {
      const path = args.find((arg) => !arg.startsWith("-"));
      const node = getNode(resolvePath(path));
      if (!node) return error(`ls: cannot access '${path}': No such file or directory`);
      if (!(node instanceof Map)) return print(path);
      const parts = Array.from(node).flatMap(([name, child]) => [entryName(name, child), "   "]);
      return print(...parts.slice(0, -1));
    },
    pathOptions,
  );
  command(
    "cd",
    "cd [dir]",
    "change directory",
    ([path = "~"]) => {
      const target = resolvePath(path);
      const node = getNode(target);
      if (!node) return error(`cd: ${path}: No such file or directory`);
      if (!(node instanceof Map)) return error(`cd: ${path}: Not a directory`);
      cwd = target;
      return undefined;
    },
    (partial) => pathOptions(partial).filter((option) => option.endsWith("/")),
  );
  command(
    "cat",
    "cat <file>",
    "read a file",
    (paths) => {
      if (!paths.length) return error("usage: cat <file>, e.g. cat about.txt");
      return paths.forEach((path) => {
        const node = getNode(resolvePath(path));
        if (!node) error(`cat: ${path}: No such file or directory`);
        else if (node instanceof Map) error(`cat: ${path}: Is a directory`);
        else node();
      });
    },
    pathOptions,
  );
  command("tree", "tree", "show files as a tree", () => {
    print(span(".", "ut-dir"));
    printTree(getNode(cwd));
  });
  command("pwd", "pwd", "print current directory", () => print(span(cwd, "ut-dir")));
  command("whoami", "whoami", "print the user", () => print(span("Atharv Agrawal", "ut-user")));
  command("date", "date", "print date and time", () => print(span(new Date().toString(), "ut-date")));
  command("echo", "echo <text>", "print text", (args) => print(args.join(" ")));
  command("history", "history", "list past commands", () =>
    history.forEach((entry, index) => print(span(`${String(index + 1).padStart(4)}  `, "ut-dim"), entry)),
  );
  command("neofetch", "neofetch", "system information", () => {
    const logo = [
      "         _",
      "     ---(_)",
      " _/  ---  \\",
      "(_) |   |",
      "  \\  --- _/",
      "     ---(_)",
    ];
    const info = [
      ["", "atharv@ubuntu"],
      ["OS: ", "Portfolio 24.04 LTS"],
      ["Host: ", "Bangalore, India"],
      ["Work: ", "Associate Software Engineer @ Incture Technologies"],
      ["Projects: ", String(projects.length)],
      ["Hobbies: ", "guitar, photography, mountains"],
    ];
    logo.forEach((row, index) =>
      print(
        span(row.padEnd(15), "ut-accent"),
        span(info[index][0], "ut-accent"),
        span(info[index][1], index ? "" : "ut-user"),
      ),
    );
    const palette = Array.from({ length: 7 }, (_, index) => span("   ", `ut-swatch-${index}`));
    print(" ".repeat(15), ...palette);
  });
  command(
    "theme",
    "theme <name>",
    "ubuntu or matrix",
    ([name]) => {
      if (name !== "ubuntu" && name !== "matrix") return error("usage: theme <ubuntu|matrix>");
      setTheme(name);
      return success("Theme set to ", span(name, "ut-accent"));
    },
    () => ["ubuntu", "matrix"],
  );
  command(
    "play",
    "play guitar",
    "strum a chord (sound on)",
    ([what]) => {
      if (what !== "guitar") return error("usage: play guitar");
      return strum() ? print(span("♪ ♫ ", "ut-ok"), span("G major", "ut-strong"), span(" ♫ ♪", "ut-ok")) : error("play: this browser has no audio support");
    },
    () => ["guitar"],
  );
  command("pacman", "pacman", "play my Pac-Man game", () => commands.get("open").run(["pacman"]));
  command(
    "sudo",
    "sudo hire-atharv",
    "the most useful command",
    (args) => {
      if (args.join(" ") !== "hire-atharv") {
        return error("visitor is not in the sudoers file. (Try: sudo hire-atharv)");
      }
      success(span("Permission granted. ", "ut-strong"), "Taking you to the contact form...");
      return goTo("contact");
    },
    () => ["hire-atharv"],
  );
  command("clear", "clear", "clear the screen", () => output.replaceChildren());
  command("exit", "exit", "close the terminal", () => closeTerminal());
  command("uname", "uname", "", () => print("Linux ubuntu (simulated in your browser)"));

  /* ---------- Shell ---------- */

  const distance = (a, b) => {
    let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
    for (let row = 1; row <= a.length; row += 1) {
      const current = [row];
      for (let column = 1; column <= b.length; column += 1) {
        current[column] = Math.min(
          previous[column] + 1,
          current[column - 1] + 1,
          previous[column - 1] + (a[row - 1] === b[column - 1] ? 0 : 1),
        );
      }
      previous = current;
    }
    return previous[b.length];
  };

  const promptParts = () => [span("atharv@ubuntu", "ut-user"), ":", span(displayPath(cwd), "ut-dir"), "$"];

  /* Repeats the typed line: known commands in green, unknown in red, flags and quotes in colour. */
  const echoLine = (raw, suffix = "") => {
    const [, space, name, rest] = raw.match(/^(\s*)(\S*)([\s\S]*)$/);
    const words = rest.split(/("[^"]*"|'[^']*'|\s+)/).filter(Boolean);
    print(
      ...promptParts(),
      ` ${space}`,
      span(name, commands.has(name.toLowerCase()) ? "ut-cmd" : "ut-bad"),
      ...words.map((word) => (/^["'-]/.test(word) ? span(word, "ut-arg") : word)),
      suffix,
    );
    output.lastChild.classList.add("ut-echo");
  };

  const refreshPrompt = () => {
    promptLabel.replaceChildren(...promptParts());
    byId("ut-title").textContent = `atharv@ubuntu: ${displayPath(cwd)}`;
  };

  const scrollToEnd = () => {
    screen.scrollTop = screen.scrollHeight;
  };

  const execute = (raw) => {
    const line = raw.trim();
    echoLine(raw);
    const echo = output.lastChild;

    if (line) {
      if (history.at(-1) !== line) history.push(line);
      // Split on spaces, keeping quoted text together.
      const [typed, ...args] = (line.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((word) =>
        word.replace(/^(["'])(.*)\1$/, "$2"),
      );
      const name = typed.toLowerCase();

      if (commands.has(name)) {
        commands.get(name).run(args);
      } else {
        const [closest] = Array.from(commands.keys())
          .map((key) => [key, distance(name.slice(0, 30), key)])
          .sort((a, b) => a[1] - b[1]);
        error(`${typed}: command not found`);
        if (closest[1] <= 2 && closest[1] < name.length) {
          hint("Did you mean ", span(closest[0], "ut-cmd"), "?");
        } else {
          hint("Type ", span("help", "ut-cmd"), " to see what you can do.");
        }
      }
    }

    historyIndex = history.length;
    refreshPrompt();
    scrollToEnd();
    // Output taller than the window: show it from its first line. Typing scrolls back down.
    if (echo.isConnected) {
      const hidden = screen.getBoundingClientRect().top - echo.getBoundingClientRect().top;
      if (hidden > 0) screen.scrollTop -= hidden + 8;
    }
  };

  const completeInput = () => {
    const value = input.value;
    const start = value.lastIndexOf(" ") + 1;
    const partial = value.slice(start);
    const isCommand = !value.slice(0, start).trim();
    const name = value.trim().split(/\s+/)[0].toLowerCase();
    const options = isCommand ? Array.from(commands.keys()) : (commands.get(name)?.complete(partial) ?? []);
    const matches = options.filter((option) => option.startsWith(partial));
    if (!matches.length) return;

    if (matches.length === 1) {
      const suffix = matches[0].endsWith("/") ? "" : " ";
      input.value = value.slice(0, start) + matches[0] + suffix;
      return;
    }

    let shared = matches[0];
    matches.forEach((match) => {
      while (!match.startsWith(shared)) shared = shared.slice(0, -1);
    });
    if (shared.length > partial.length) {
      input.value = value.slice(0, start) + shared;
    } else {
      echoLine(value);
      print(...matches.flatMap((match) => [span(match, match.endsWith("/") ? "ut-dir" : "ut-cmd"), "   "]));
      scrollToEnd();
    }
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const { value } = input;
    input.value = "";
    execute(value);
  });

  input.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (!event.ctrlKey && !event.altKey && !event.metaKey && event.key !== "Shift") scrollToEnd();

    // On an empty line Tab keeps its normal job, so keyboard users can leave the terminal.
    if (event.key === "Tab" && !event.shiftKey && input.value) {
      event.preventDefault();
      completeInput();
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const step = event.key === "ArrowUp" ? -1 : 1;
      historyIndex = Math.max(0, Math.min(history.length, historyIndex + step));
      input.value = history[historyIndex] ?? "";
    } else if (event.ctrlKey && event.key.toLowerCase() === "l") {
      event.preventDefault();
      output.replaceChildren();
    } else if (
      event.ctrlKey &&
      event.key.toLowerCase() === "c" &&
      input.selectionStart === input.selectionEnd &&
      !window.getSelection().toString()
    ) {
      event.preventDefault();
      echoLine(input.value, span("^C", "ut-dim"));
      input.value = "";
      historyIndex = history.length;
      scrollToEnd();
    }
  });

  /* ---------- Window ---------- */

  const isNarrow = () => window.matchMedia("(width <= 767px)").matches;

  const welcome = () => {
    heading("Welcome to Atharv's terminal", "Getting to know about me!");
    hint(
      "Try ",
      ...["help", "projects", "skills", "neofetch"].flatMap((name, index) => [index ? "  " : "", span(name, "ut-cmd")]),
    );
  };

  function openTerminal() {
    win.hidden = false;
    launcher.setAttribute("aria-expanded", "true");
    if (!output.childNodes.length) welcome();
    // Anchor by the top-left corner so the resize handle follows the pointer.
    if (!isNarrow() && !win.style.left) moveTo(win.offsetLeft, win.offsetTop);
    refreshPrompt();
    scrollToEnd();
    input.focus({ preventScroll: true });
  }

  function minimizeTerminal() {
    win.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
    launcher.focus({ preventScroll: true });
  }

  function closeTerminal() {
    output.replaceChildren();
    input.value = "";
    cwd = HOME;
    win.classList.remove("maximized");
    win.removeAttribute("style");
    minimizeTerminal();
  }

  const toggleMaximize = () => win.classList.toggle("maximized");

  document.querySelectorAll("[data-terminal-open]").forEach((button) =>
    button.addEventListener("click", () => {
      if (button === launcher && !win.hidden) minimizeTerminal();
      else openTerminal();
    }),
  );
  byId("ut-minimize").addEventListener("click", minimizeTerminal);
  byId("ut-maximize").addEventListener("click", toggleMaximize);
  byId("ut-close").addEventListener("click", closeTerminal);

  win.querySelectorAll(".ut-chip").forEach((chip) =>
    chip.addEventListener("click", () => execute(chip.dataset.command)),
  );

  screen.addEventListener("click", (event) => {
    if (!event.target.closest("a") && !window.getSelection().toString()) {
      input.focus({ preventScroll: true });
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey && event.altKey && event.code === "KeyT") {
      event.preventDefault();
      if (win.hidden) openTerminal();
      else minimizeTerminal();
    } else if (event.key === "Escape" && win.contains(document.activeElement)) {
      minimizeTerminal();
    }
  });

  /* Keep the title bar reachable wherever the window is dragged. */
  const moveTo = (left, top) => {
    const maxLeft = Math.max(0, window.innerWidth - win.offsetWidth);
    const maxTop = Math.max(0, window.innerHeight - win.offsetHeight);
    win.style.left = `${Math.max(0, Math.min(maxLeft, left))}px`;
    win.style.top = `${Math.max(0, Math.min(maxTop, top))}px`;
    win.style.right = "auto";
    win.style.bottom = "auto";
  };

  let drag = null;
  titlebar.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || event.target.closest("button")) return;
    if (isNarrow() || win.classList.contains("maximized")) return;
    const box = win.getBoundingClientRect();
    drag = { x: event.clientX - box.left, y: event.clientY - box.top };
    titlebar.setPointerCapture(event.pointerId);
  });
  titlebar.addEventListener("pointermove", (event) => {
    if (drag) moveTo(event.clientX - drag.x, event.clientY - drag.y);
  });
  const endDrag = () => {
    drag = null;
  };
  titlebar.addEventListener("pointerup", endDrag);
  titlebar.addEventListener("pointercancel", endDrag);
  titlebar.addEventListener("dblclick", (event) => {
    if (!event.target.closest("button")) toggleMaximize();
  });

  window.addEventListener("resize", () => {
    if (isNarrow()) win.removeAttribute("style");
    else if (!win.hidden && win.style.left) moveTo(win.offsetLeft, win.offsetTop);
  });

  try {
    if (localStorage.getItem("theme") === "ubuntu") setTheme("ubuntu");
  } catch {
    // Storage blocked: keep the default theme.
  }
})();
