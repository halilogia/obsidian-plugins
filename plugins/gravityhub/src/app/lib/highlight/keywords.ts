export const TS_KEYWORDS = [
  'abstract', 'as', 'asserts', 'async', 'await', 'break', 'case', 'catch',
  'class', 'const', 'constructor', 'continue', 'declare', 'default', 'delete',
  'do', 'else', 'enum', 'export', 'extends', 'false', 'finally', 'for', 'from',
  'function', 'get', 'if', 'implements', 'import', 'in', 'infer', 'instanceof',
  'interface', 'is', 'keyof', 'let', 'module', 'namespace', 'new', 'null', 'of',
  'override', 'private', 'protected', 'public', 'readonly', 'return',
  'satisfies', 'set', 'static', 'super', 'switch', 'this', 'throw', 'true',
  'try', 'type', 'typeof', 'undefined', 'var', 'void', 'while', 'yield',
] as const;

export const TS_TYPES = [
  'any', 'bigint', 'boolean', 'never', 'number', 'object', 'string', 'symbol',
  'unknown', 'Array', 'Date', 'Error', 'Function', 'Map', 'Omit', 'Partial',
  'Pick', 'Promise', 'Readonly', 'Record', 'Set',
] as const;

export const JS_KEYWORDS = [
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue',
  'debugger', 'default', 'delete', 'do', 'else', 'export', 'extends', 'false',
  'finally', 'for', 'from', 'function', 'get', 'if', 'import', 'in',
  'instanceof', 'let', 'new', 'null', 'of', 'return', 'set', 'static', 'super',
  'switch', 'this', 'throw', 'true', 'try', 'typeof', 'undefined', 'var',
  'void', 'while', 'with', 'yield',
] as const;

export const GD_KEYWORDS = [
  'and', 'as', 'assert', 'await', 'break', 'breakpoint', 'class', 'class_name',
  'const', 'continue', 'elif', 'else', 'enum', 'export', 'extends', 'false',
  'for', 'func', 'if', 'in', 'is', 'match', 'not', 'null', 'onready', 'or',
  'pass', 'preload', 'return', 'self', 'signal', 'static', 'super', 'tool',
  'true', 'var', 'when', 'while', 'yield',
] as const;

export const GD_TYPES = [
  'AABB', 'Array', 'Basis', 'Callable', 'Color', 'Dictionary', 'Node', 'Node2D',
  'Node3D', 'NodePath', 'Object', 'PackedByteArray', 'PackedColorArray',
  'PackedFloat32Array', 'PackedInt32Array', 'PackedStringArray',
  'PackedVector2Array', 'PackedVector3Array', 'Plane', 'Quaternion', 'RID',
  'Rect2', 'Rect2i', 'RefCounted', 'Resource', 'Signal', 'String', 'StringName',
  'Transform2D', 'Transform3D', 'Variant', 'Vector2', 'Vector2i', 'Vector3',
  'Vector3i', 'Vector4', 'bool', 'float', 'int', 'void',
] as const;

export const PY_KEYWORDS = [
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break',
  'case', 'class', 'cls', 'continue', 'def', 'del', 'elif', 'else', 'except',
  'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda',
  'match', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'self', 'try',
  'while', 'with', 'yield',
] as const;

export const PY_TYPES = [
  'Any', 'BaseException', 'Callable', 'Dict', 'Exception', 'Iterable',
  'Iterator', 'List', 'Optional', 'Sequence', 'Set', 'Tuple', 'Union', 'bool',
  'bytearray', 'bytes', 'complex', 'dict', 'float', 'frozenset', 'int', 'list',
  'object', 'set', 'str', 'tuple',
] as const;

export const RS_KEYWORDS = [
  'as', 'async', 'await', 'break', 'const', 'continue', 'crate', 'dyn', 'else',
  'enum', 'extern', 'false', 'fn', 'for', 'if', 'impl', 'in', 'let', 'loop',
  'match', 'mod', 'move', 'mut', 'pub', 'ref', 'return', 'self', 'static',
  'struct', 'super', 'trait', 'true', 'type', 'unsafe', 'use', 'where', 'while',
] as const;

export const RS_TYPES = [
  'Arc', 'BTreeMap', 'BTreeSet', 'Box', 'Cell', 'Clone', 'Copy', 'Cow',
  'Debug', 'Default', 'Display', 'Duration', 'Err', 'Error', 'From', 'HashMap',
  'HashSet', 'Into', 'Iterator', 'None', 'Ok', 'Option', 'Ordering', 'OsStr',
  'OsString', 'Path', 'PathBuf', 'PhantomData', 'Rc', 'RefCell', 'Result',
  'Self', 'Some', 'String', 'TryFrom', 'TryInto', 'Vec', 'bool', 'char', 'f32',
  'f64', 'i128', 'i16', 'i32', 'i64', 'i8', 'isize', 'str', 'u128', 'u16',
  'u32', 'u64', 'u8', 'usize',
] as const;

export const SH_KEYWORDS = [
  'alias', 'break', 'case', 'cd', 'continue', 'declare', 'do', 'done', 'echo',
  'elif', 'else', 'esac', 'eval', 'exec', 'exit', 'export', 'fi', 'for',
  'function', 'if', 'in', 'local', 'printf', 'read', 'readonly', 'return',
  'select', 'set', 'shift', 'source', 'test', 'then', 'trap', 'unset', 'until',
  'while',
] as const;
