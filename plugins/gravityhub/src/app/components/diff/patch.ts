export type RowType = 'add' | 'del' | 'ctx' | 'hunk' | 'meta';

export interface Row {
  type: RowType;
  oldNo: number | null;
  newNo: number | null;
  text: string;
}

const META_PREFIX =
  /^(diff --git|index |--- |\+\+\+ |new file mode|deleted file mode|similarity index|rename from|rename to|Binary files|old mode|new mode)/;

export function parsePatch(patch: string): Row[] {
  const rows: Row[] = [];
  let oldNo = 0;
  let newNo = 0;

  for (const line of patch.split('\n')) {
    if (META_PREFIX.test(line)) continue;

    if (line.startsWith('@@')) {
      const match = /@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
      if (match) {
        oldNo = Number(match[1]);
        newNo = Number(match[2]);
      }
      rows.push({ type: 'hunk', oldNo: null, newNo: null, text: line });
      continue;
    }

    if (line.startsWith('+')) {
      rows.push({ type: 'add', oldNo: null, newNo, text: line.slice(1) });
      newNo += 1;
      continue;
    }

    if (line.startsWith('-')) {
      rows.push({ type: 'del', oldNo, newNo: null, text: line.slice(1) });
      oldNo += 1;
      continue;
    }

    if (line.startsWith('\\')) {
      rows.push({ type: 'meta', oldNo: null, newNo: null, text: line });
      continue;
    }

    if (line.startsWith(' ') || line === '') {
      rows.push({ type: 'ctx', oldNo, newNo, text: line.slice(1) });
      oldNo += 1;
      newNo += 1;
      continue;
    }

    rows.push({ type: 'meta', oldNo: null, newNo: null, text: line });
  }

  return rows;
}
