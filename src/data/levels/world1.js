export const world1Levels = [
  {
    id: 0,
    worldId: 1,
    title: 'First Boot: Terminal Awakening',
    subtitle: 'Orientation, working directory, and listing files',
    xpReward: 100,
    learningObjectives: [
      'Understand what a Linux shell prompt represents',
      'Check your current directory with pwd and identity with whoami',
      'List visible and hidden files using ls and ls -la',
    ],
    theory:
      'In Linux, everything starts in the shell. Your prompt `analyst@lq-server-01:~$` shows your username, hostname, and current working directory (`~` is your home `/home/analyst`). Use `pwd` to print the full path, `whoami` to confirm your user, and `ls -la` to inspect all files including hidden dotfiles starting with `.`.',
    practicalScenario:
      'You have just SSHed into a fresh Ubuntu training node (`lq-server-01`). Before touching any production files, orient yourself and create your personal workspace directory.',
    commandChallenges: ['pwd', 'whoami', 'ls -la', 'mkdir ~/workspace'],
    setup(sim) {
      sim.vfs.writeFile('/home/analyst/.mission_brief', 'AGENT BRIEF: Create ~/workspace and ~/workspace/status.txt\n', {
        owner: 'analyst',
        group: 'analyst',
        mode: 0o644,
        bypassPerms: true,
      })
    },
    guidedMissions: [
      {
        id: 'w1-0-g1',
        text: 'Create a directory named `workspace` inside `/home/analyst`',
        hint: 'Use `mkdir ~/workspace` or `mkdir workspace` from your home directory.',
        validate: (s) => s.vfs.exists('/home/analyst/workspace') && s.vfs.stat('/home/analyst/workspace').type === 'dir',
      },
      {
        id: 'w1-0-g2',
        text: 'Create an empty file `/home/analyst/workspace/status.txt`',
        hint: 'Use `touch ~/workspace/status.txt`.',
        validate: (s) => s.vfs.exists('/home/analyst/workspace/status.txt'),
      },
    ],
    independentMissions: [
      {
        id: 'w1-0-i1',
        text: 'Record your username (`analyst`) inside `/home/analyst/workspace/status.txt`',
        hint: 'Try `whoami > ~/workspace/status.txt` or `echo analyst > ~/workspace/status.txt`.',
        validate: (s) =>
          s.vfs.exists('/home/analyst/workspace/status.txt') &&
          s.vfs.readFile('/home/analyst/workspace/status.txt', { bypassPerms: true }).includes('analyst'),
      },
    ],
    finalAssessment: {
      summary: 'Verify your workspace directory and status file are properly initialized.',
      tasks: [
        {
          id: 'w1-0-a1',
          text: 'Create `/home/analyst/workspace/ready.flag`',
          hint: 'Run `touch ~/workspace/ready.flag`.',
          validate: (s) => s.vfs.exists('/home/analyst/workspace/ready.flag'),
        },
      ],
    },
  },
  {
    id: 1,
    worldId: 1,
    title: 'Filesystem Navigation',
    subtitle: 'Traversing /etc, /var, and relative vs absolute paths',
    xpReward: 120,
    learningObjectives: [
      'Distinguish absolute paths (`/etc/hostname`) from relative paths (`../var`)',
      'Navigate directories with `cd` and inspect directory trees',
      'Read system configuration files with `cat`',
    ],
    theory:
      'Linux uses a single unified tree rooted at `/`. `/etc` holds configuration, `/var/log` holds logs, `/home` holds user directories, and `/tmp` holds temporary files. `cd ..` moves up one level, `cd ~` returns home, and `cd /` jumps to root.',
    practicalScenario:
      'An engineer left a configuration note in `/opt/deploy/target.conf`. Navigate the filesystem, inspect it, and copy its value into your home directory.',
    commandChallenges: ['cd /opt/deploy', 'cat /etc/hostname', 'ls -la /var/log'],
    setup(sim) {
      sim.vfs.mkdir('/opt/deploy', { recursive: true, bypassPerms: true })
      sim.vfs.writeFile('/opt/deploy/target.conf', 'DEPLOY_ENV=staging\nCLUSTER=eu-west-1\n', { bypassPerms: true })
    },
    guidedMissions: [
      {
        id: 'w1-1-g1',
        text: 'Create `/home/analyst/documents/env.conf`',
        hint: 'Use `touch ~/documents/env.conf` or `cp /opt/deploy/target.conf ~/documents/env.conf`.',
        validate: (s) => s.vfs.exists('/home/analyst/documents/env.conf'),
      },
    ],
    independentMissions: [
      {
        id: 'w1-1-i1',
        text: 'Copy the contents of `/opt/deploy/target.conf` into `/home/analyst/documents/env.conf`',
        hint: 'Use `cp /opt/deploy/target.conf ~/documents/env.conf`.',
        validate: (s) =>
          s.vfs.exists('/home/analyst/documents/env.conf') &&
          s.vfs.readFile('/home/analyst/documents/env.conf', { bypassPerms: true }).includes('CLUSTER=eu-west-1'),
      },
    ],
    finalAssessment: {
      summary: 'Confirm you can also capture the server hostname into `/home/analyst/documents/host.txt`.',
      tasks: [
        {
          id: 'w1-1-a1',
          text: 'Write `/etc/hostname` contents into `/home/analyst/documents/host.txt`',
          hint: 'Run `cat /etc/hostname > ~/documents/host.txt`.',
          validate: (s) =>
            s.vfs.exists('/home/analyst/documents/host.txt') &&
            s.vfs.readFile('/home/analyst/documents/host.txt', { bypassPerms: true }).includes('lq-server-01'),
        },
      ],
    },
  },
  {
    id: 2,
    worldId: 1,
    title: 'File Surgery: Copy, Move & Purge',
    subtitle: 'Managing files, directories, and cleanup safely',
    xpReward: 140,
    learningObjectives: [
      'Create nested directories with `mkdir -p`',
      'Copy, rename, and move files using `cp` and `mv`',
      'Safely remove obsolete files and directories with `rm` and `rm -r`',
    ],
    theory:
      '`mkdir -p a/b/c` creates parent directories automatically. `mv` both moves and renames files. `rm file` deletes a file, while `rm -r dir` removes a directory recursively. Always double-check paths before running `rm -rf`!',
    practicalScenario:
      'The `/tmp/staging` directory is cluttered with an outdated `old_backup.tar` and an unorganized `incoming` folder. Archive the valid config and clean up the stale artifact.',
    commandChallenges: ['mkdir -p ~/archive/2026', 'mv src dest', 'rm /tmp/staging/old_backup.tar'],
    setup(sim) {
      sim.vfs.mkdir('/tmp/staging/incoming', { recursive: true, mode: 0o777, bypassPerms: true })
      sim.vfs.writeFile('/tmp/staging/old_backup.tar', 'CORRUPT_ARCHIVE', { owner: 'analyst', group: 'analyst', bypassPerms: true })
      sim.vfs.writeFile('/tmp/staging/incoming/app.yml', 'port: 8080\nmode: prod\n', { owner: 'analyst', group: 'analyst', bypassPerms: true })
    },
    guidedMissions: [
      {
        id: 'w1-2-g1',
        text: 'Create nested directory `/home/analyst/archive/configs`',
        hint: 'Use `mkdir -p ~/archive/configs`.',
        validate: (s) => s.vfs.exists('/home/analyst/archive/configs'),
      },
      {
        id: 'w1-2-g2',
        text: 'Move `/tmp/staging/incoming/app.yml` to `/home/analyst/archive/configs/app.yml`',
        hint: 'Use `mv /tmp/staging/incoming/app.yml ~/archive/configs/app.yml`.',
        validate: (s) =>
          s.vfs.exists('/home/analyst/archive/configs/app.yml') && !s.vfs.exists('/tmp/staging/incoming/app.yml'),
      },
    ],
    independentMissions: [
      {
        id: 'w1-2-i1',
        text: 'Delete the stale `/tmp/staging/old_backup.tar` file',
        hint: 'Run `rm /tmp/staging/old_backup.tar`.',
        validate: (s) => !s.vfs.exists('/tmp/staging/old_backup.tar'),
      },
    ],
    finalAssessment: {
      summary: 'Create a backup copy of `app.yml` named `app.yml.bak` in the same folder.',
      tasks: [
        {
          id: 'w1-2-a1',
          text: 'Copy `~/archive/configs/app.yml` to `~/archive/configs/app.yml.bak`',
          hint: 'Use `cp ~/archive/configs/app.yml ~/archive/configs/app.yml.bak`.',
          validate: (s) =>
            s.vfs.exists('/home/analyst/archive/configs/app.yml.bak') &&
            s.vfs.readFile('/home/analyst/archive/configs/app.yml.bak', { bypassPerms: true }).includes('port: 8080'),
        },
      ],
    },
  },
  {
    id: 3,
    worldId: 1,
    title: 'Inspecting Logs & Text',
    subtitle: 'Reading slices of files with head, tail, wc, and grep',
    xpReward: 150,
    learningObjectives: [
      'Inspect the top or bottom of large files with `head -n` and `tail -n`',
      'Count lines and words using `wc -l`',
      'Filter matching lines using `grep`',
    ],
    theory:
      'Production logs can have millions of lines, so `cat` is rarely ideal. `head -n 5` shows the first 5 lines, `tail -n 10` shows the last 10, `wc -l` counts lines, and `grep "ERROR" file` extracts only lines matching a pattern.',
    practicalScenario:
      'An application server wrote a diagnostic log to `/var/log/app-boot.log`. Extract all `ERROR` lines into your home directory for the engineering team.',
    commandChallenges: ['head -n 5 /var/log/app-boot.log', 'tail -n 5 /var/log/app-boot.log', 'grep ERROR /var/log/app-boot.log'],
    setup(sim) {
      const lines = [
        '2026-12-08 08:00:01 INFO Initializing worker pool',
        '2026-12-08 08:00:02 INFO Loading config /etc/app.conf',
        '2026-12-08 08:00:03 ERROR Failed to bind cache socket on :6379',
        '2026-12-08 08:00:04 WARN Retrying cache connection',
        '2026-12-08 08:00:05 ERROR Timeout connecting to redis-01',
        '2026-12-08 08:00:06 INFO Fallback to local memory cache',
      ]
      sim.vfs.writeFile('/var/log/app-boot.log', lines.join('\n') + '\n', { bypassPerms: true })
    },
    guidedMissions: [
      {
        id: 'w1-3-g1',
        text: 'Filter `ERROR` lines from `/var/log/app-boot.log` into `/home/analyst/errors.log`',
        hint: 'Use `grep ERROR /var/log/app-boot.log > ~/errors.log`.',
        validate: (s) => {
          if (!s.vfs.exists('/home/analyst/errors.log')) return false
          const content = s.vfs.readFile('/home/analyst/errors.log', { bypassPerms: true })
          return content.includes('Failed to bind cache socket') && !content.includes('INFO')
        },
      },
    ],
    independentMissions: [
      {
        id: 'w1-3-i1',
        text: 'Save the last 2 lines of `/var/log/app-boot.log` to `/home/analyst/latest.log`',
        hint: 'Use `tail -n 2 /var/log/app-boot.log > ~/latest.log`.',
        validate: (s) => {
          if (!s.vfs.exists('/home/analyst/latest.log')) return false
          const content = s.vfs.readFile('/home/analyst/latest.log', { bypassPerms: true })
          return content.includes('Fallback to local memory cache') && !content.includes('Initializing worker pool')
        },
      },
    ],
    finalAssessment: {
      summary: 'Count how many lines are in `/home/analyst/errors.log` and save the output to `/home/analyst/error_count.txt`.',
      tasks: [
        {
          id: 'w1-3-a1',
          text: 'Write the line count of `~/errors.log` to `~/error_count.txt`',
          hint: 'Run `wc -l ~/errors.log > ~/error_count.txt`.',
          validate: (s) =>
            s.vfs.exists('/home/analyst/error_count.txt') &&
            s.vfs.readFile('/home/analyst/error_count.txt', { bypassPerms: true }).includes('2'),
        },
      ],
    },
  },
  {
    id: 4,
    worldId: 1,
    title: 'Finding Lost Artifacts',
    subtitle: 'Locating files across the system with find and symlinks',
    xpReward: 160,
    learningObjectives: [
      'Search directory trees with `find <path> -name <pattern>`',
      'Create symbolic links with `ln -s`',
      'Inspect file metadata with `stat`',
    ],
    theory:
      '`find /var -name "*.conf"` recursively searches for files matching a pattern. Symbolic links (`ln -s target link_name`) act as shortcuts pointing to another file or directory, commonly used in `/etc/nginx/sites-enabled`.',
    practicalScenario:
      'A developer misplaced a `.secret` token file somewhere inside `/opt`. Locate it and create a symbolic link to it at `/home/analyst/token.link`.',
    commandChallenges: ['find /opt -name "*.secret"', 'ln -s /path/to/target ~/token.link', 'stat ~/token.link'],
    setup(sim) {
      sim.vfs.mkdir('/opt/releases/v2/keys', { recursive: true, bypassPerms: true })
      sim.vfs.writeFile('/opt/releases/v2/keys/api.secret', 'LQ_KEY_9981_ALPHA\n', { bypassPerms: true })
    },
    guidedMissions: [
      {
        id: 'w1-4-g1',
        text: 'Create a symbolic link `/home/analyst/token.link` pointing to `/opt/releases/v2/keys/api.secret`',
        hint: 'First find it with `find /opt -name "*.secret"`, then run `ln -s /opt/releases/v2/keys/api.secret ~/token.link`.',
        validate: (s) => {
          if (!s.vfs.exists('/home/analyst/token.link')) return false
          const st = s.vfs.stat('/home/analyst/token.link', { followSymlinks: false })
          return st.type === 'symlink' && st.target === '/opt/releases/v2/keys/api.secret'
        },
      },
    ],
    independentMissions: [
      {
        id: 'w1-4-i1',
        text: 'Copy the secret value read through `~/token.link` into `/home/analyst/extracted.txt`',
        hint: 'Run `cat ~/token.link > ~/extracted.txt`.',
        validate: (s) =>
          s.vfs.exists('/home/analyst/extracted.txt') &&
          s.vfs.readFile('/home/analyst/extracted.txt', { bypassPerms: true }).includes('LQ_KEY_9981_ALPHA'),
      },
    ],
    finalAssessment: {
      summary: 'World 1 Capstone: Organize your findings in `/home/analyst/world1_complete.txt` with `PASS`.',
      tasks: [
        {
          id: 'w1-4-a1',
          text: 'Write `PASS` to `/home/analyst/world1_complete.txt`',
          hint: 'Run `echo PASS > ~/world1_complete.txt`.',
          validate: (s) =>
            s.vfs.exists('/home/analyst/world1_complete.txt') &&
            s.vfs.readFile('/home/analyst/world1_complete.txt', { bypassPerms: true }).trim() === 'PASS',
        },
      ],
    },
  },
]

export const world2Levels = [
  {
    id: 5,
    worldId: 2,
    title: 'Permissions & chmod Mastery',
    subtitle: 'Understanding rwx, octal modes, and fixing locked files',
    xpReward: 180,
    learningObjectives: [
      'Read `ls -l` permission strings (`rwxr-xr--`)',
      'Apply octal permissions (`755`, `644`, `600`) and symbolic (`+x`) with `chmod`',
      'Protect sensitive SSH/API keys with `600`',
    ],
    theory:
      'Every Linux file has Owner (u), Group (g), and Other (o) permissions: Read=4, Write=2, Execute=1. `chmod 755 script.sh` gives `rwxr-xr-x` (executable). `chmod 600 key.pem` restricts a private key so only the owner can read/write it.',
    practicalScenario:
      'A deployment script `/home/analyst/scripts/deploy.sh` is missing execute permissions, and `/home/analyst/.ssh_key` is dangerously world-readable (`644`). Fix both!',
    commandChallenges: ['ls -l ~/scripts', 'chmod +x ~/scripts/deploy.sh', 'chmod 600 ~/.ssh_key'],
    setup(sim) {
      sim.vfs.writeFile('/home/analyst/scripts/deploy.sh', '#!/bin/bash\necho "Deploying..."\n', {
        owner: 'analyst',
        group: 'analyst',
        mode: 0o644,
        bypassPerms: true,
      })
      sim.vfs.writeFile('/home/analyst/.ssh_key', '-----BEGIN OPENSSH PRIVATE KEY-----\nSIMULATED\n', {
        owner: 'analyst',
        group: 'analyst',
        mode: 0o644,
        bypassPerms: true,
      })
    },
    guidedMissions: [
      {
        id: 'w2-5-g1',
        text: 'Make `/home/analyst/scripts/deploy.sh` executable (`755` or `+x`)',
        hint: 'Run `chmod 755 ~/scripts/deploy.sh`.',
        validate: (s) => (s.vfs.stat('/home/analyst/scripts/deploy.sh').mode & 0o100) !== 0,
      },
    ],
    independentMissions: [
      {
        id: 'w2-5-i1',
        text: 'Lock `/home/analyst/.ssh_key` to `0600` (owner read/write only)',
        hint: 'Run `chmod 600 ~/.ssh_key`.',
        validate: (s) => s.vfs.stat('/home/analyst/.ssh_key').mode === 0o600,
      },
    ],
    finalAssessment: {
      summary: 'Create `/home/analyst/scripts/audit.sh` with mode `0700`.',
      tasks: [
        {
          id: 'w2-5-a1',
          text: 'Create `~/scripts/audit.sh` with permissions `0700`',
          hint: 'Run `touch ~/scripts/audit.sh && chmod 700 ~/scripts/audit.sh`.',
          validate: (s) =>
            s.vfs.exists('/home/analyst/scripts/audit.sh') &&
            s.vfs.stat('/home/analyst/scripts/audit.sh').mode === 0o700,
        },
      ],
    },
  },
  {
    id: 6,
    worldId: 2,
    title: 'Users, Groups & Sudo',
    subtitle: 'Identity management, /etc/passwd, useradd, and ownership',
    xpReward: 200,
    learningObjectives: [
      'Inspect users and groups with `id`, `/etc/passwd`, and `/etc/group`',
      'Create accounts and groups with `sudo useradd` and `sudo groupadd`',
      'Transfer file ownership using `sudo chown`',
    ],
    theory:
      'Linux separates privileges using UIDs and GIDs. Regular users cannot modify system files without `sudo`. `sudo useradd -m alice` creates user `alice` with a home directory, and `sudo chown alice:alice file` changes ownership.',
    practicalScenario:
      'A new junior engineer named `devon` needs an account with a home directory, membership in the `adm` group, and ownership of `/srv/webapp`.',
    commandChallenges: ['id', 'sudo useradd -m -G adm devon', 'sudo chown -R devon:adm /srv/webapp'],
    setup(sim) {
      sim.vfs.mkdir('/srv/webapp', { recursive: true, mode: 0o755, bypassPerms: true })
      sim.vfs.writeFile('/srv/webapp/index.js', 'console.log("app");\n', { bypassPerms: true })
    },
    guidedMissions: [
      {
        id: 'w2-6-g1',
        text: 'Create user `devon` with a home directory (`-m`)',
        hint: 'Run `sudo useradd -m devon`.',
        validate: (s) => Boolean(s.users.getUser('devon')) && s.vfs.exists('/home/devon'),
      },
    ],
    independentMissions: [
      {
        id: 'w2-6-i1',
        text: 'Add `devon` to the `adm` group',
        hint: 'Run `sudo usermod -aG adm devon`.',
        validate: (s) => s.users.getUser('devon')?.groups.includes('adm'),
      },
    ],
    finalAssessment: {
      summary: 'Change ownership of `/srv/webapp` to `devon:adm`.',
      tasks: [
        {
          id: 'w2-6-a1',
          text: 'Set `/srv/webapp` owner to `devon` and group to `adm`',
          hint: 'Run `sudo chown -R devon:adm /srv/webapp`.',
          validate: (s) => {
            const st = s.vfs.stat('/srv/webapp')
            return st.owner === 'devon' && st.group === 'adm'
          },
        },
      ],
    },
  },
  {
    id: 7,
    worldId: 2,
    title: 'Pipelines & Redirections',
    subtitle: 'Chaining stdout/stdin with |, >, >>, tee, and &&',
    xpReward: 210,
    learningObjectives: [
      'Connect commands together using pipes (`|`)',
      'Understand overwrite (`>`) vs append (`>>`) redirection',
      'Duplicate stream output to screen and file using `tee`',
    ],
    theory:
      'The Unix philosophy: write small tools that do one thing well, and compose them with pipes (`|`). `cmd1 | cmd2` sends stdout of `cmd1` into stdin of `cmd2`. `>` overwrites a file, whereas `>>` appends without erasing.',
    practicalScenario:
      'Extract all unique shell paths from `/etc/passwd`, sort them, and save the clean list to `/home/analyst/shells.txt`.',
    commandChallenges: ['cut -d: -f7 /etc/passwd | sort -u', 'echo "line" >> file.txt', 'cat file | tee copy.txt'],
    setup() {},
    guidedMissions: [
      {
        id: 'w2-7-g1',
        text: 'Extract field 7 (`cut -d: -f7`) of `/etc/passwd` sorted uniquely into `/home/analyst/shells.txt`',
        hint: 'Run `cut -d: -f7 /etc/passwd | sort -u > ~/shells.txt`.',
        validate: (s) => {
          if (!s.vfs.exists('/home/analyst/shells.txt')) return false
          const content = s.vfs.readFile('/home/analyst/shells.txt', { bypassPerms: true })
          return content.includes('/bin/bash') && content.includes('/usr/sbin/nologin')
        },
      },
    ],
    independentMissions: [
      {
        id: 'w2-7-i1',
        text: 'Append `VERIFIED` to `/home/analyst/shells.txt` without overwriting existing lines',
        hint: 'Use `echo VERIFIED >> ~/shells.txt`.',
        validate: (s) => {
          if (!s.vfs.exists('/home/analyst/shells.txt')) return false
          const content = s.vfs.readFile('/home/analyst/shells.txt', { bypassPerms: true })
          return content.includes('/bin/bash') && content.includes('VERIFIED')
        },
      },
    ],
    finalAssessment: {
      summary: 'Count the lines in `/etc/passwd` that contain `/bin/bash` and store the count in `/home/analyst/bash_users.txt`.',
      tasks: [
        {
          id: 'w2-7-a1',
          text: 'Pipe `grep /bin/bash /etc/passwd | wc -l` into `~/bash_users.txt`',
          hint: 'Run `grep /bin/bash /etc/passwd | wc -l > ~/bash_users.txt`.',
          validate: (s) =>
            s.vfs.exists('/home/analyst/bash_users.txt') &&
            s.vfs.readFile('/home/analyst/bash_users.txt', { bypassPerms: true }).trim() === '2',
        },
      ],
    },
  },
  {
    id: 8,
    worldId: 2,
    title: 'Text Processing: awk, sed & sort',
    subtitle: 'Transforming structured logs and CSV/whitespace data',
    xpReward: 220,
    learningObjectives: [
      'Extract columns from whitespace-delimited output using `awk`',
      'Perform inline search-and-replace using `sed`',
      'Rank frequencies using `sort | uniq -c | sort -rn`',
    ],
    theory:
      '`awk \'{print $1}\'` prints the first column of each line. `sed \'s/old/new/g\'` replaces text patterns. Combining `sort | uniq -c | sort -rn` is the classic sysadmin idiom for finding top talkers in logs.',
    practicalScenario:
      'Analyze `/var/log/requests.txt` to find the top requesting IP addresses and sanitize `http://` to `https://` in `/home/analyst/urls.txt`.',
    commandChallenges: [`awk '{print $1}' /var/log/requests.txt | sort | uniq -c | sort -rn`, `sed 's/http:/https:/g' ~/urls.txt`],
    setup(sim) {
      sim.vfs.writeFile(
        '/var/log/requests.txt',
        [
          '10.10.20.99 GET /login',
          '10.10.20.15 GET /index.html',
          '10.10.20.99 POST /login',
          '10.10.20.99 POST /login',
          '10.10.20.15 GET /api/health',
        ].join('\n') + '\n',
        { bypassPerms: true }
      )
      sim.vfs.writeFile('/home/analyst/urls.txt', 'http://internal.app\nhttp://api.internal\n', {
        owner: 'analyst',
        group: 'analyst',
        mode: 0o644,
        bypassPerms: true,
      })
    },
    guidedMissions: [
      {
        id: 'w2-8-g1',
        text: 'Use `awk` + `sort` + `uniq -c` on `/var/log/requests.txt` to save IP counts to `/home/analyst/ip_counts.txt`',
        hint: `Run \`awk '{print $1}' /var/log/requests.txt | sort | uniq -c > ~/ip_counts.txt\`.`,
        validate: (s) =>
          s.vfs.exists('/home/analyst/ip_counts.txt') &&
          s.vfs.readFile('/home/analyst/ip_counts.txt', { bypassPerms: true }).includes('3 10.10.20.99'),
      },
    ],
    independentMissions: [
      {
        id: 'w2-8-i1',
        text: 'Convert `http:` to `https:` from `~/urls.txt` into `~/urls_secure.txt` using `sed`',
        hint: `Run \`sed 's/http:/https:/g' ~/urls.txt > ~/urls_secure.txt\`.`,
        validate: (s) =>
          s.vfs.exists('/home/analyst/urls_secure.txt') &&
          s.vfs.readFile('/home/analyst/urls_secure.txt', { bypassPerms: true }).includes('https://internal.app'),
      },
    ],
    finalAssessment: {
      summary: 'Extract only the HTTP methods (column 2) from `/var/log/requests.txt` uniquely into `~/methods.txt`.',
      tasks: [
        {
          id: 'w2-8-a1',
          text: 'Write unique HTTP methods (`GET`, `POST`) to `~/methods.txt`',
          hint: `Run \`awk '{print $2}' /var/log/requests.txt | sort -u > ~/methods.txt\`.`,
          validate: (s) => {
            if (!s.vfs.exists('/home/analyst/methods.txt')) return false
            const c = s.vfs.readFile('/home/analyst/methods.txt', { bypassPerms: true })
            return c.includes('GET') && c.includes('POST')
          },
        },
      ],
    },
  },
  {
    id: 9,
    worldId: 2,
    title: 'Environment & Shell Mastery',
    subtitle: 'Variables, PATH, exit codes, and compound commands',
    xpReward: 230,
    learningObjectives: [
      'Inspect and export environment variables (`env`, `export`)',
      'Use conditional chaining (`&&`, `||`) based on exit codes (`$?`)',
      'Locate executables in `$PATH` with `which`',
    ],
    theory:
      'Every Linux command returns an exit code: `0` means success, non-zero means failure. `cmd1 && cmd2` runs `cmd2` only if `cmd1` succeeds; `cmd1 || cmd2` runs `cmd2` only if `cmd1` fails. Environment variables like `$USER` and `$PATH` configure your session.',
    practicalScenario:
      'Export a custom `APP_MODE=production` environment variable and write it along with your `curl` binary path into `/home/analyst/env_report.txt`.',
    commandChallenges: ['export APP_MODE=production', 'which curl', 'echo $?'],
    setup() {},
    guidedMissions: [
      {
        id: 'w2-9-g1',
        text: 'Export environment variable `APP_MODE=production`',
        hint: 'Run `export APP_MODE=production`.',
        validate: (s) => s.shell.env.APP_MODE === 'production',
      },
    ],
    independentMissions: [
      {
        id: 'w2-9-i1',
        text: 'Save the path of `curl` (`which curl`) to `/home/analyst/curl_path.txt`',
        hint: 'Run `which curl > ~/curl_path.txt`.',
        validate: (s) =>
          s.vfs.exists('/home/analyst/curl_path.txt') &&
          s.vfs.readFile('/home/analyst/curl_path.txt', { bypassPerms: true }).includes('/usr/bin/curl'),
      },
    ],
    finalAssessment: {
      summary: 'Write `$APP_MODE` into `/home/analyst/env_report.txt` using environment expansion.',
      tasks: [
        {
          id: 'w2-9-a1',
          text: 'Write `production` to `~/env_report.txt` via `echo $APP_MODE > ~/env_report.txt`',
          hint: 'Run `echo $APP_MODE > ~/env_report.txt`.',
          validate: (s) =>
            s.vfs.exists('/home/analyst/env_report.txt') &&
            s.vfs.readFile('/home/analyst/env_report.txt', { bypassPerms: true }).trim() === 'production',
        },
      ],
    },
  },
]
