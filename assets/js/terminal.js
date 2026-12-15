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

  const certifications = texts(document, "#certifications li");
  const resumeUrl = byId("resume-link")?.href;
  const sections = Array.from(document.querySelectorAll("main section[id]"), (section) => section.id);

  const timeline = (id) =>
    Array.from(document.querySelectorAll(`#${id} .timeline-item`), (item) =>
      [
        `* ${text(item.querySelector("h4"))}`,
        `  ${text(item.querySelector(".timeline-org"))}`,
        `  ${text(item.querySelector(".timeline-date"))}`,
        ...(item.querySelector("li")
          ? texts(item, "li").map((entry) => `  - ${entry}`)
          : [`  ${text(item.querySelector(".timeline-text"))}`]),
      ].join("\n"),
    ).join("\n\n");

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

  const error = (message) => print(span(message, "ut-error"));

  const printSkills = () =>
    skills.forEach((category) =>
      print(span(`${category.name}/`.padEnd(12), "ut-dir"), category.items.join(", ")),
    );

  const printContacts = () =>
    contacts.forEach(({ label, value, url }) =>
      print(span(label.padEnd(11), "ut-accent"), url ? anchor(value, url) : value),
    );

  const printProject = (project) => {
    print(span(`# ${project.name}`, "ut-accent"), ` (${project.kind})`);
    print(project.description);
    print(span("Tags: ", "ut-dim"), project.tags.join(", "));
    project.links.forEach(({ label, url }) => print(span(`${label}: `, "ut-dim"), anchor(url, url)));
    if (!project.links.length) print(span("No public link yet.", "ut-dim"));
  };

  /* ---------- Virtual file system: Map = directory, function = file ---------- */

  const home = new Map([
    [
      "projects",
      new Map(projects.map((project) => [`${project.slug}.md`, () => printProject(project)])),
    ],
    ["about.txt", () => print(texts(document, "#about-bio p").join("\n\n"))],
    ["certifications.txt", () => print(certifications.join("\n"))],
    ["contact.txt", printContacts],
    ["education.txt", () => print(timeline("education"))],
    ["experience.txt", () => print(timeline("experience"))],
    ["resume.pdf", () => print("resume.pdf is a PDF. Try ", span("resume", "ut-accent"), " to open it.")],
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

  const entryName = (name, node) =>
    node instanceof Map ? span(`${name}/`, "ut-dir") : span(name);

  /* ---------- Actions ---------- */

  const openUrl = (label, url) => {
    print("Opening ", anchor(label, url), " ...");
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
      print(`${indent}${last ? "└── " : "├── "}`, entryName(name, child));
      if (child instanceof Map) printTree(child, `${indent}${last ? "    " : "│   "}`);
    });
  };

  command("help", "help", "show this list", () => {
    commands.forEach(({ usage, summary }) => {
      if (summary) print(span(usage.padEnd(20), "ut-accent"), summary);
    });
    print(span("Tab completes, Up/Down browse history, Ctrl+L clears, Esc minimizes.", "ut-dim"));
  });
  command("about", "about", "who I am", () => home.get("about.txt")());
  command("projects", "projects", "list my projects", () => {
    projects.forEach((project) => print(span(project.slug.padEnd(18), "ut-dir"), project.kind));
    print(span("Use: open <name>, or cat projects/<name>.md", "ut-dim"));
  });
  command("skills", "skills", "what I work with", printSkills);
  command("experience", "experience", "where I've worked", () => home.get("experience.txt")());
  command("education", "education", "where I've studied", () => home.get("education.txt")());
  command("certifications", "certifications", "courses I've passed", () => home.get("certifications.txt")());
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
      return print(`Scrolled to ${id}.`);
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
  command("pwd", "pwd", "print current directory", () => print(cwd));
  command("whoami", "whoami", "print the user", () => print("atharv"));
  command("date", "date", "print date and time", () => print(new Date().toString()));
  command("echo", "echo <text>", "print text", (args) => print(args.join(" ")));
  command("history", "history", "list past commands", () =>
    history.forEach((entry, index) => print(`${String(index + 1).padStart(4)}  ${entry}`)),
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
      ["Work: ", "Associate Software Engineer @ Incture"],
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
  });
  command(
    "theme",
    "theme <name>",
    "ubuntu or matrix",
    ([name]) => {
      if (name !== "ubuntu" && name !== "matrix") return error("usage: theme <ubuntu|matrix>");
      setTheme(name);
      return print(`Theme set to ${name}.`);
    },
    () => ["ubuntu", "matrix"],
  );
  command(
    "play",
    "play guitar",
    "strum a chord (sound on)",
    ([what]) => {
      if (what !== "guitar") return error("usage: play guitar");
      return strum() ? print("♪ G major ♪") : error("play: this browser has no audio support");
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
      print(span("Permission granted. ", "ut-user"), "Taking you to the contact form...");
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

  const refreshPrompt = () => {
    promptLabel.replaceChildren(...promptParts());
    byId("ut-title").textContent = `atharv@ubuntu: ${displayPath(cwd)}`;
  };

  const scrollToEnd = () => {
    screen.scrollTop = screen.scrollHeight;
  };

  const execute = (raw) => {
    const line = raw.trim();
    print(...promptParts(), ` ${raw}`);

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
          print("Did you mean ", span(closest[0], "ut-accent"), "?");
        } else {
          print("Type ", span("help", "ut-accent"), " to see what you can do.");
        }
      }
    }

    historyIndex = history.length;
    refreshPrompt();
    scrollToEnd();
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
      print(...promptParts(), ` ${value}`);
      print(matches.join("   "));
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
      print(...promptParts(), ` ${input.value}^C`);
      input.value = "";
      historyIndex = history.length;
      scrollToEnd();
    }
  });

  /* ---------- Window ---------- */

  const isNarrow = () => window.matchMedia("(width <= 767px)").matches;

  const welcome = () => {
    print("Welcome to Atharv's portfolio terminal!");
    print("Type ", span("help", "ut-accent"), " to see the commands, or try ", span("neofetch", "ut-accent"), ".");
    print();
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
