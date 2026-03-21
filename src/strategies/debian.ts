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

import {BaseStrategy, BuildUpdatesOptions, BaseStrategyOptions} from './base';
import {Update} from '../update';
import {Changelog} from '../updaters/changelog';
import {DebianChangelog} from '../updaters/debian/debian-changelog';

const DEFAULT_DEBIAN_CHANGELOG_PATH = 'debian/changelog';

export interface DebianStrategyOptions extends BaseStrategyOptions {
  maintainerName?: string;
  maintainerEmail?: string;
  debianChangelogPath?: string;
}

/**
 * Format a Date as an RFC 2822 string suitable for a debian changelog trailer.
 * Uses UTC so it is deterministic regardless of the host timezone.
 */
function formatRFC2822(date: Date): string {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const d = days[date.getUTCDay()];
  const day = String(date.getUTCDate()).padStart(2, '0');
  const mon = months[date.getUTCMonth()];
  const yr = date.getUTCFullYear();
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${d}, ${day} ${mon} ${yr} ${hh}:${mm}:${ss} +0000`;
}

/**
 * Release strategy for Debian packages. Updates debian/changelog with a new
 * release stanza and optionally also updates CHANGELOG.md.
 */
export class Debian extends BaseStrategy {
  private maintainerName: string;
  private maintainerEmail: string;
  private debianChangelogPath: string;

  constructor(options: DebianStrategyOptions) {
    super(options);
    this.maintainerName = options.maintainerName ?? 'Simbe Robotics';
    this.maintainerEmail = options.maintainerEmail ?? 'code@simberobotics.com';
    this.debianChangelogPath =
      options.debianChangelogPath ?? DEFAULT_DEBIAN_CHANGELOG_PATH;
  }

  protected async buildUpdates(
    options: BuildUpdatesOptions
  ): Promise<Update[]> {
    const updates: Update[] = [];
    const version = options.newVersion;
    const date = formatRFC2822(new Date());

    updates.push({
      path: this.addPath(this.debianChangelogPath),
      createIfMissing: false,
      updater: new DebianChangelog({
        version,
        changelogEntry: options.changelogEntry,
        maintainerName: this.maintainerName,
        maintainerEmail: this.maintainerEmail,
        date,
      }),
    });

    if (!this.skipChangelog) {
      updates.push({
        path: this.addPath(this.changelogPath),
        createIfMissing: true,
        updater: new Changelog({
          version,
          changelogEntry: options.changelogEntry,
        }),
      });
    }

    return updates;
  }
}
