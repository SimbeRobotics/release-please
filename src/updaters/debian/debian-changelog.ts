// Copyright 2026 Simbe Robotics, Inc.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import {DefaultUpdater, UpdateOptions} from '../default';

export interface DebianChangelogOptions extends UpdateOptions {
  changelogEntry: string;
  maintainerName: string;
  maintainerEmail: string;
  // RFC 2822 formatted date string, e.g. "Thu, 20 Mar 2025 12:00:00 +0000"
  date: string;
  urgency?: string;
}

/**
 * Extract debian-formatted bullet points from a markdown changelog entry.
 * Takes lines starting with * or - and converts them to "  * text" format.
 */
function extractBullets(changelogEntry: string): string {
  const bullets = changelogEntry
    .split('\n')
    .filter(line => /^\s*[*-]\s+/.test(line))
    .map(line => `  * ${line.replace(/^\s*[*-]\s+/, '').trim()}`);
  return bullets.join('\n');
}

/**
 * Updates a debian/changelog file by prepending a new release stanza.
 * Parses the package name and distribution from the existing file content.
 */
export class DebianChangelog extends DefaultUpdater {
  private changelogEntry: string;
  private maintainerName: string;
  private maintainerEmail: string;
  private date: string;
  private urgency: string;

  constructor(options: DebianChangelogOptions) {
    super(options);
    this.changelogEntry = options.changelogEntry;
    this.maintainerName = options.maintainerName;
    this.maintainerEmail = options.maintainerEmail;
    this.date = options.date;
    this.urgency = options.urgency ?? 'medium';
  }

  updateContent(content: string | undefined): string {
    const existing = content ?? '';

    // Parse package name and distribution from the first line.
    // Debian changelog first line format:
    //   package-name (version) distribution; urgency=level
    const firstLine = existing.split('\n')[0] ?? '';
    const headerMatch = firstLine.match(/^(\S+)\s+\([^)]+\)\s+([^;]+);/);
    const packageName = headerMatch ? headerMatch[1] : 'package';
    const distribution = headerMatch ? headerMatch[2].trim() : 'unstable';

    const bullets = extractBullets(this.changelogEntry);
    const body = bullets || `  * Release ${this.version}`;

    const stanza = `${packageName} (${this.version}) ${distribution}; urgency=${this.urgency}\n\n${body}\n\n -- ${this.maintainerName} <${this.maintainerEmail}>  ${this.date}\n\n`;

    return stanza + existing;
  }
}
