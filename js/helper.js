// 本机读日志的小助手。只读 ~/.claude/projects 和 ~/.codex/sessions，把每一行压成很短的事件交给页面。
// 一次启动、长期驻留：先补历史，再每秒看一眼谁长大了。Perl是macOS自带的；没有就用Python 3，两份逻辑一致。
// 输出为制表符分隔： F 新文件 | E 事件 | S 进度
export const PERL = String.raw`
use strict; use warnings; use Time::HiRes qw(sleep time); use Time::Local qw(timegm); use IO::Handle;
 my ($days, $skip, $once) = @ARGV; $days ||= 30; my $H = $ENV{HOME};
my $C = ($ENV{CLAUDE_CONFIG_DIR} || "$H/.claude") . "/projects"; my $X = ($ENV{CODEX_HOME} || "$H/.codex") . "/sessions";
my (%f, %known, %dc, $n); $n = 0; my $cut = time - $days * 86400;
if ($skip && open(my $s, "<", $skip)) { while (<$s>) { chomp; my ($p, $z) = split /\t/; $known{$p} = $z if defined $z; } close $s; }
my $S = qr/(?:[^"\\]|\\u[0-9a-fA-F]{4}|\\.)/;
sub ts { my $t = shift; return 0 unless $t =~ /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.(\d{1,3}))?/; my $k = "$1$2$3"; $dc{$k} = timegm(0, 0, 0, $3, $2 - 1, $1) unless exists $dc{$k}; return ($dc{$k} + $4 * 3600 + $5 * 60 + $6) * 1000 + ($7 ? $7 * 10 ** (3 - length $7) : 0); }
sub cut { my ($s, $m) = @_; return "" unless defined $s; if (length($s) > $m) { $s = substr($s, 0, $m); $s =~ s/\\(?:u[0-9a-fA-F]{0,3})?$//; $s =~ s/[\xC0-\xFF][\x80-\xBF]*$//; } $s =~ s/[\t\r\n]/ /g; return $s; }
sub e { my $f = shift; print join("\t", "E", $f->{i}, map { defined $_ ? $_ : "" } @_), "\n"; }
sub arg { my ($n, $in, $l, $at) = @_; my $g = sub { my $k = shift; return $1 if $in =~ /"$k":"($S*+)/; return $1 if $k eq "file_path" && substr($l, $at) =~ /"$k":"($S{0,400})/; return undef; };
  if ($n =~ /^(?:Edit|Write|MultiEdit|NotebookEdit|Read|NotebookRead)$/) { return $g->("file_path") // $g->("notebook_path"); } if ($n eq "Bash") { my $d = $g->("description"); my $c = $g->("command"); return cut($c, 150) . ($d ? "\\u0001" . cut($d, 90) : ""); }
  return $g->("pattern") if $n =~ /^(?:Grep|Glob)$/; return $g->("url") if $n eq "WebFetch"; return $g->("query") if $n eq "WebSearch"; return $g->("description") if $n =~ /^(?:Agent|Task)$/; return $g->("skill") if $n eq "Skill"; return ""; }
sub claude { my ($f, $l) = @_; my $ty = index($l, '"type":"assistant"') >= 0 ? "a" : index($l, '"type":"user"') >= 0 ? "u" : index($l, '"type":"system"') >= 0 ? "s" : "o";
  if ($ty eq "o") { if (index($l, '-title"') >= 0 || index($l, '"agent-name"') >= 0) { e($f, "N", 0, cut($1, 160), "") if $l =~ /"(?:customTitle|agentName)":"($S*+)"/; e($f, "N", 0, cut($1, 160), "ai") if $l =~ /"aiTitle":"($S*+)"/; } return; }
  return if index($l, '"isSidechain":true') >= 0; my $t = $l =~ /"timestamp":"([^"]{10,40})"/ ? ts($1) : 0; return unless $t;
  if (!$f->{cwd} && $l =~ /"cwd":"($S*+)"/) { my $cw = $1; my $en = $l =~ /"entrypoint":"([^"]*)"/ ? $1 : ""; e($f, "M", $t, $cw, $en); $f->{cwd} = 1; }
  if ($ty eq "u") {
    if (index($l, '"type":"tool_result"') >= 0) { my $id = $l =~ /"tool_use_id":"([^"]*)"/ ? $1 : ""; e($f, "R", $t, index($l, '"is_error":true') >= 0 ? "e" : "", $id); return; }
    my $x = $l =~ /"role":"user","content":"($S{0,260})/ ? $1 : $l =~ /"type":"text","text":"($S{0,260})/ ? $1 : ""; my $fl = "";
    $fl .= "c" if index($l, '"isCompactSummary":true') >= 0; $fl .= "s" if index($l, '"isMeta":true') >= 0; $fl .= "i" if $x =~ /^\[Request interrupted/; $fl .= "k" if $x =~ /^<(?:command|local-command|bash|task-notification)/; e($f, "P", $t, cut($x, 240), $fl); return; }
  if ($ty eq "s") { my $u = $l =~ /"subtype":"([^"]*)"/ ? $1 : ""; if ($u eq "turn_duration") { my $du = $l =~ /"durationMs":(\d+)/ ? "$1" : 0; my $pb = $l =~ /"pendingBackgroundAgentCount":(\d+)/ ? "$1" : 0; e($f, "D", $t, $du, $pb); } elsif ($u eq "stop_hook_summary") { e($f, "H", $t) unless index($l, '"preventedContinuation":true') >= 0; } elsif ($u eq "compact_boundary") { e($f, "C", $t); } return; }
  if ($l =~ /"model":"([^"<]+)"/ && $1 ne ($f->{model} || "")) { $f->{model} = $1; e($f, "G", $t, $1); }
  if (index($l, '"isApiErrorMessage":true') >= 0) { e($f, "X", $t, cut($l =~ /"type":"text","text":"($S{0,260})/ ? $1 : "", 240)); return; }
  if ($l =~ /"id":"(msg_[^"]+)"/ && $1 ne ($f->{mid} || "")) { $f->{mid} = $1; e($f, "K", $t, $1) if $l =~ /"output_tokens":(\d+)/; my $u = 0; for my $k ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens") { $u += $1 if $l =~ /"$k":(\d+)/; } e($f, "U", $t, $u, 0) if $u; }
  my $stop = $l =~ /"stop_reason":"([^"]*)"/ ? $1 : ""; my $hit = 0;
  while ($l =~ /"type":"tool_use","id":"([^"]*)","name":"([^"]*)","input":\{/g) { my ($id, $nm, $at) = ($1, $2, pos $l); $hit = 1; e($f, "T", $t, $nm, cut(arg($nm, substr($l, $at, 1600), $l, $at), 300), $id); }
  my $x = $l =~ /"type":"text","text":"($S{0,260})/ ? $1 : ""; e($f, "A", $t, $stop, cut($x, 240)) if !$hit || $x ne ""; }
sub codex { my ($f, $l) = @_; return unless $l =~ /^\{"timestamp":"([^"]+)"(?:,"ordinal":\d+)?,"type":"([a-z_]+)"/; my ($t, $ty) = (ts($1), $2); return unless $t;
  if ($ty eq "session_meta") { my $src = $l =~ /"source":"([^"]*)"/ ? $1 : index($l, '"source":{') >= 0 ? "sub" : ""; e($f, "M", $t, $1, $src) if $l =~ /"cwd":"($S*+)"/; return; }
  if ($ty eq "turn_context") { if ($l =~ /"model":"([^"]+)"/ && $1 ne ($f->{model} || "")) { $f->{model} = $1; e($f, "G", $t, $1); } return; }
  return unless $l =~ /"payload":\{"type":"([A-Za-z_]+)"/; my $p = $1;
  if ($ty eq "event_msg") {
    if ($p eq "task_started" || $p eq "turn_started") { e($f, "B", $t); } elsif ($p eq "task_complete" || $p eq "turn_complete") { e($f, "A", $t, "end_turn", cut($l =~ /"last_agent_message":"($S{0,260})/ ? $1 : "", 240)); e($f, "D", $t, $l =~ /"duration_ms":(\d+)/ ? $1 : 0, 0); }
    elsif ($p eq "turn_aborted") { e($f, "P", $t, "", "i"); } elsif ($p eq "user_message") { e($f, "P", $t, cut($l =~ /"message":"($S{0,260})/ ? $1 : "", 240), ""); }
    elsif ($p eq "context_compacted") { e($f, "C", $t); } elsif ($p eq "token_count") { e($f, "K", $t, $1) if $l =~ /"total_token_usage":\{[^}]*"output_tokens":(\d+)/; if ($l =~ /"last_token_usage":\{[^}]*"total_tokens":(\d+)/) { my $u = "$1"; my $w = $l =~ /"model_context_window":(\d+)/ ? "$1" : 0; e($f, "U", $t, $u, $w) if $u > 0; } }
    elsif ($p eq "item_completed" && $l =~ /"item":\{"type":"UserMessage"/) { e($f, "P", $t, cut($l =~ /"text":"($S{0,260})/ ? $1 : "", 240), ""); } return; }
  if ($ty eq "response_item") {
    if ($p eq "function_call") { my $nm = $l =~ /"name":"([^"]*)"/ ? $1 : "tool"; my $a = $l =~ /"arguments":"($S{0,420})/ ? $1 : ""; e($f, "T", $t, "cx:$nm", cut($a, 400), $l =~ /"call_id":"([^"]*)"/ ? $1 : ""); }
    elsif ($p eq "custom_tool_call") { my $nm = $l =~ /"name":"([^"]*)"/ ? $1 : "tool"; my $id = $l =~ /"call_id":"([^"]*)"/ ? $1 : ""; my $any = 0; while ($l =~ /\*\*\* (?:Update|Add|Delete) File: ((?:[^"\\\n]|\\(?!n).)+)/g) { $any = 1; e($f, "T", $t, "Edit", cut($1, 300), $id); } e($f, "T", $t, "cx:$nm", cut($l =~ /"input":"($S{0,420})/ ? $1 : "", 400), $id) unless $any; }
    elsif ($p eq "local_shell_call") { e($f, "T", $t, "Bash", cut($l =~ /"command":\["($S{0,200})/ ? $1 : "", 200), $l =~ /"call_id":"([^"]*)"/ ? $1 : ""); } elsif ($p eq "web_search_call") { e($f, "T", $t, "WebSearch", cut($l =~ /"query":"($S{0,200})/ ? $1 : "", 200), ""); e($f, "R", $t, "", ""); }
    elsif ($p =~ /_output$/) { my $bad = $l =~ /exited with code [1-9]|\\"exit_code\\":\s*[1-9]|"success":false/ ? "e" : ""; e($f, "R", $t, $bad, $l =~ /"call_id":"([^"]*)"/ ? $1 : ""); } return; } }
sub feed { my $f = shift; my $z = -s $f->{p}; return 0 unless defined $z; $f->{o} = 0 if $z < $f->{o}; return 0 if $z == $f->{o}; open(my $h, "<", $f->{p}) or return 0; binmode $h; seek $h, $f->{o}, 0; my $go = $f->{k} eq "c" ? \&claude : \&codex;
  while (defined(my $l = <$h>)) { last unless substr($l, -1) eq "\n"; $f->{o} += length $l; $go->($f, $l); } close $h; $f->{seen} = time; return 1; }
sub find { my $all = shift; my @r; my $now = time; my $add = sub { my ($k, $p) = @_; return if $f{$p}; my @s = stat $p; return unless @s && $s[9] >= $cut && $s[7] > 0; return if defined $known{$p} && $known{$p} == $s[7] && $s[9] < $now - 7200; push @r, [$k, $p, $s[7], $s[9]]; };
  if (opendir(my $d, $C)) { for my $q (sort grep { !/^\./ } readdir $d) { next unless -d "$C/$q"; opendir(my $g, "$C/$q") or next; for (grep { /\.jsonl$/ } readdir $g) { $add->("c", "$C/$q/$_"); } closedir $g; } closedir $d; }
  my $dn = $all ? $days + 3 : 3; my %u; for my $i (-1 .. $dn) { my @g = localtime($now - $i * 86400); my $q = sprintf("%s/%04d/%02d/%02d", $X, $g[5] + 1900, $g[4] + 1, $g[3]); next if $u{$q}++; opendir(my $g2, $q) or next; for (grep { /\.jsonl$/ } readdir $g2) { $add->("x", "$q/$_"); } closedir $g2; } return sort { $b->[3] <=> $a->[3] } @r; }
sub take { my ($k, $p, $z, $m) = @{ $_[0] }; my $f = { k => $k, p => $p, o => 0, i => $n++, seen => $m }; $f{$p} = $f; (my $q = $p) =~ s/[\t\n]/ /g; print join("\t", "F", $f->{i}, $k, $q, $z, int $m), "\n"; feed($f); my @s = stat $p; print join("\t", "Z", $f->{i}, $f->{o}, @s ? int $s[9] : 0), "\n"; }
my @a = find(1); my $tot = @a; my $i = 0; print "S\tstart\t$tot\n"; for (@a) { take($_); $i++; if ($i % 5 == 0 || $i == $tot) { print "S\tprog\t$i\t$tot\n"; STDOUT->flush; } } print "S\tready\t$tot\n"; STDOUT->flush; exit 0 if $once;
my $k = 0; my $hot = 0; my $ppid = getppid(); while (1) { sleep 1.0; exit 0 if getppid() != $ppid; $k++; my $now = time; for my $f (values %f) { next if $now - $f->{seen} > 3 * 86400; next if $now - $f->{seen} > 3600 && $k % 6; $hot = 4 if feed($f); } for ($k % 3 == 0 ? find(0) : ()) { take($_); $hot = 4; } print "S\tbeat\n" if $k % 10 == 0 || $hot-- > 0; $hot = 0 if $hot < 0; STDOUT->flush; }
`;

export const PYTHON = String.raw`
import os,re,sys,time,calendar
days=float(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1] else 30; skip=sys.argv[2] if len(sys.argv)>2 else ''; once=len(sys.argv)>3 and sys.argv[3]
H=os.environ.get('HOME','');C=(os.environ.get('CLAUDE_CONFIG_DIR') or H+'/.claude')+'/projects';X=(os.environ.get('CODEX_HOME') or H+'/.codex')+'/sessions'
O=sys.stdout.buffer; F={}; known={}; dc={}; cutoff=time.time()-days*86400; n=0
if skip:
    try:
        for l in open(skip,encoding='utf-8',errors='replace'):
            a=l.rstrip('\n').split('\t')
            if len(a)>1: known[a[0]]=int(a[1])
    except OSError: pass
S=rb'(?:[^"\\]|\\u[0-9a-fA-F]{4}|\\.)'
def rx(p): return re.compile(p.replace(b'$S',S),re.S)
TS=re.compile(rb'^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.(\d{1,3}))?')
def ts(t):
    m=TS.match(t)
    if not m: return 0
    k=t[:10]
    if k not in dc: dc[k]=calendar.timegm((int(m[1]),int(m[2]),int(m[3]),0,0,0))
    return (dc[k]+int(m[4])*3600+int(m[5])*60+int(m[6]))*1000+(int(m[7].ljust(3,b'0')) if m[7] else 0)
def cut(s,m):
    if s is None: return b''
    if len(s)>m:
        s=s[:m]; s=re.sub(rb'\\(?:u[0-9a-fA-F]{0,3})?$',b'',s); s=re.sub(rb'[\xc0-\xff][\x80-\xbf]*$',b'',s)
    return re.sub(rb'[\t\r\n]',b' ',s)
def b(x): return x if isinstance(x,bytes) else str(x).encode()
def e(f,*a): O.write(b'\t'.join([b'E',b(f['i'])]+[b(x) if x is not None else b'' for x in a])+b'\n')
def g1(p,l,at=0):
    m=p.search(l,at); return m[1] if m else None
R={k:rx(v) for k,v in dict(ts=rb'"timestamp":"([^"]{10,40})"',cwd=rb'"cwd":"($S*)"',ent=rb'"entrypoint":"([^"]*)"',tid=rb'"tool_use_id":"([^"]*)"',uc=rb'"role":"user","content":"($S{0,260})',tx=rb'"type":"text","text":"($S{0,260})',sub=rb'"subtype":"([^"]*)"',dur=rb'"durationMs":(\d+)',pb=rb'"pendingBackgroundAgentCount":(\d+)',model=rb'"model":"([^"<]+)"',mid=rb'"id":"(msg_[^"]+)"',ot=rb'"output_tokens":(\d+)',stop=rb'"stop_reason":"([^"]*)"',tu=rb'"type":"tool_use","id":"([^"]*)","name":"([^"]*)","input":\{',ct=rb'"(?:customTitle|agentName)":"($S*)"',at=rb'"aiTitle":"($S*)"',
 xh=rb'^\{"timestamp":"([^"]+)"(?:,"ordinal":\d+)?,"type":"([a-z_]+)"',src=rb'"source":"([^"]*)"',pt=rb'"payload":\{"type":"([A-Za-z_]+)"',lam=rb'"last_agent_message":"($S{0,260})',dms=rb'"duration_ms":(\d+)',msg=rb'"message":"($S{0,260})',tot=rb'"total_token_usage":\{[^}]*"output_tokens":(\d+)',text=rb'"text":"($S{0,260})',name=rb'"name":"([^"]*)"',args=rb'"arguments":"($S{0,420})',cid=rb'"call_id":"([^"]*)"',inp=rb'"input":"($S{0,420})',pf=rb'\*\*\* (?:Update|Add|Delete) File: ((?:[^"\\\n]|\\(?!n).)+)',cmd=rb'"command":\["($S{0,200})',q=rb'"query":"($S{0,200})',bad=rb'exited with code [1-9]|\\"exit_code\\":\s*[1-9]|"success":false').items()}
KA={k:rx(b'"'+k.encode()+rb'":"($S*)') for k in ['file_path','notebook_path','command','description','pattern','url','query','skill']}; FP=rx(rb'"file_path":"($S{0,400})')
def arg(nm,l,at):
    s=l[at:at+1600]; g=lambda k: g1(KA[k],s)
    if nm in (b'Edit',b'Write',b'MultiEdit',b'NotebookEdit',b'Read',b'NotebookRead'):
        v=g('file_path'); v=v if v is not None else g1(FP,l,at); return v if v is not None else g('notebook_path')
    if nm==b'Bash':
        d=g('description'); return cut(g('command'),150)+((b'\\u0001'+cut(d,90)) if d else b'')
    k={b'Grep':'pattern',b'Glob':'pattern',b'WebFetch':'url',b'WebSearch':'query',b'Agent':'description',b'Task':'description',b'Skill':'skill'}.get(nm); return g(k) if k else b''
def claude(f,l):
    ty='a' if b'"type":"assistant"' in l else 'u' if b'"type":"user"' in l else 's' if b'"type":"system"' in l else 'o'
    if ty=='o':
        if b'-title"' in l or b'"agent-name"' in l:
            v=g1(R['ct'],l)
            if v is not None: e(f,'N',0,cut(v,160),'')
            v=g1(R['at'],l)
            if v is not None: e(f,'N',0,cut(v,160),'ai')
        return
    if b'"isSidechain":true' in l: return
    v=g1(R['ts'],l); t=ts(v) if v else 0
    if not t: return
    if not f.get('cwd'):
        v=g1(R['cwd'],l)
        if v is not None: f['cwd']=1; e(f,'M',t,v,g1(R['ent'],l) or b'')
    if ty=='u':
        if b'"type":"tool_result"' in l: e(f,'R',t,'e' if b'"is_error":true' in l else '',g1(R['tid'],l) or b''); return
        x=g1(R['uc'],l); x=x if x is not None else (g1(R['tx'],l) or b''); fl=''
        if b'"isCompactSummary":true' in l: fl+='c'
        if b'"isMeta":true' in l: fl+='s'
        if x.startswith(b'[Request interrupted'): fl+='i'
        if re.match(rb'<(?:command|local-command|bash|task-notification)',x): fl+='k'
        e(f,'P',t,cut(x,240),fl); return
    if ty=='s':
        u=g1(R['sub'],l) or b''
        if u==b'turn_duration': e(f,'D',t,g1(R['dur'],l) or 0,g1(R['pb'],l) or 0)
        elif u==b'stop_hook_summary':
            if b'"preventedContinuation":true' not in l: e(f,'H',t)
        elif u==b'compact_boundary': e(f,'C',t)
        return
    v=g1(R['model'],l)
    if v and v!=f.get('model'): f['model']=v; e(f,'G',t,v)
    if b'"isApiErrorMessage":true' in l: e(f,'X',t,cut(g1(R['tx'],l) or b'',240)); return
    v=g1(R['mid'],l)
    if v and v!=f.get('mid'):
        f['mid']=v; o=g1(R['ot'],l)
        if o: e(f,'K',t,o)
        u=sum(int(g1(k,l) or 0) for k in CU)
        if u: e(f,'U',t,u,0)
    stop=g1(R['stop'],l) or b''; hit=0
    for m in R['tu'].finditer(l): hit=1; e(f,'T',t,m[2],cut(arg(m[2],l,m.end()),300),m[1])
    x=g1(R['tx'],l) or b''
    if not hit or x: e(f,'A',t,stop,cut(x,240))
CU=[re.compile(b'"%s":(\\d+)'%k) for k in (b'input_tokens',b'cache_read_input_tokens',b'cache_creation_input_tokens')]; LU=re.compile(rb'"last_token_usage":\{[^}]*"total_tokens":(\d+)'); MW=re.compile(rb'"model_context_window":(\d+)')
def codex(f,l):
    m=R['xh'].match(l)
    if not m: return
    t,ty=ts(m[1]),m[2]
    if not t: return
    if ty==b'session_meta':
        s=g1(R['src'],l); s=s if s is not None else (b'sub' if b'"source":{' in l else b''); v=g1(R['cwd'],l)
        if v is not None: e(f,'M',t,v,s)
        return
    if ty==b'turn_context':
        v=g1(R['model'],l)
        if v and v!=f.get('model'): f['model']=v; e(f,'G',t,v)
        return
    p=g1(R['pt'],l)
    if not p: return
    if ty==b'event_msg':
        if p in (b'task_started',b'turn_started'): e(f,'B',t)
        elif p in (b'task_complete',b'turn_complete'): e(f,'A',t,'end_turn',cut(g1(R['lam'],l) or b'',240)); e(f,'D',t,g1(R['dms'],l) or 0,0)
        elif p==b'turn_aborted': e(f,'P',t,'','i')
        elif p==b'user_message': e(f,'P',t,cut(g1(R['msg'],l) or b'',240),'')
        elif p==b'context_compacted': e(f,'C',t)
        elif p==b'token_count':
            v=g1(R['tot'],l)
            if v: e(f,'K',t,v)
            u=int(g1(LU,l) or 0)
            if u>0: e(f,'U',t,u,g1(MW,l) or 0)
        elif p==b'item_completed' and b'"item":{"type":"UserMessage"' in l: e(f,'P',t,cut(g1(R['text'],l) or b'',240),'')
        return
    if ty==b'response_item':
        cid=g1(R['cid'],l) or b''
        if p==b'function_call': e(f,'T',t,b'cx:'+(g1(R['name'],l) or b'tool'),cut(g1(R['args'],l) or b'',400),cid)
        elif p==b'custom_tool_call':
            a=0
            for m in R['pf'].finditer(l): a=1; e(f,'T',t,'Edit',cut(m[1],300),cid)
            if not a: e(f,'T',t,b'cx:'+(g1(R['name'],l) or b'tool'),cut(g1(R['inp'],l) or b'',400),cid)
        elif p==b'local_shell_call': e(f,'T',t,'Bash',cut(g1(R['cmd'],l) or b'',200),cid)
        elif p==b'web_search_call': e(f,'T',t,'WebSearch',cut(g1(R['q'],l) or b'',200),''); e(f,'R',t,'','')
        elif p.endswith(b'_output'): e(f,'R',t,'e' if R['bad'].search(l) else '',cid)
def feed(f):
    try: z=os.path.getsize(f['p'])
    except OSError: return
    if z<f['o']: f['o']=0
    if z==f['o']: return
    go=claude if f['k']=='c' else codex
    try:
        with open(f['p'],'rb') as h:
            h.seek(f['o'])
            for l in h:
                if not l.endswith(b'\n'): break
                f['o']+=len(l); go(f,l)
    except OSError: return
    f['seen']=time.time(); return True
def find(al):
    r=[]; now=time.time()
    def add(k,p):
        if p in F: return
        try: s=os.stat(p)
        except OSError: return
        if s.st_mtime<cutoff or s.st_size<=0: return
        if known.get(p)==s.st_size and s.st_mtime<now-7200: return
        r.append((k,p,s.st_size,s.st_mtime))
    try: ds=sorted(x for x in os.listdir(C) if not x.startswith('.'))
    except OSError: ds=[]
    for q in ds:
        try:
            for y in os.listdir(C+'/'+q):
                if y.endswith('.jsonl'): add('c',C+'/'+q+'/'+y)
        except OSError: pass
    u=set()
    for i in range(-1,int(days+3 if al else 3)+1):
        g=time.localtime(now-i*86400); q='%s/%04d/%02d/%02d'%(X,g.tm_year,g.tm_mon,g.tm_mday)
        if q in u: continue
        u.add(q)
        try:
            for y in os.listdir(q):
                if y.endswith('.jsonl'): add('x',q+'/'+y)
        except OSError: pass
    return sorted(r,key=lambda a:-a[3])
def take(a):
    global n
    k,p,z,m=a; f=dict(k=k,p=p,o=0,i=n,seen=m); n+=1; F[p]=f; O.write(b'\t'.join([b'F',b(f['i']),b(k),re.sub(rb'[\t\n]',b' ',os.fsencode(p)),b(z),b(int(m))])+b'\n'); feed(f)
    try: mt=int(os.stat(p).st_mtime)
    except OSError: mt=0
    O.write(b'\t'.join([b'Z',b(f['i']),b(f['o']),b(mt)])+b'\n')
a=find(True); tot=len(a); O.write(b'S\tstart\t%d\n'%tot); i=0
for x in a:
    take(x); i+=1
    if i%5==0 or i==tot: O.write(b'S\tprog\t%d\t%d\n'%(i,tot)); O.flush()
O.write(b'S\tready\t%d\n'%tot); O.flush()
if once: sys.exit(0)
k=0; hot=0; pp=os.getppid()
while True:
    time.sleep(1.0)
    if os.getppid()!=pp: sys.exit(0)
    k+=1; now=time.time()
    for f in list(F.values()):
        if now-f['seen']>3*86400 or (now-f['seen']>3600 and k%6): continue
        if feed(f): hot=4
    if k%3==0:
        for x in find(False): take(x); hot=4
    if k%10==0 or hot>0: O.write(b'S\tbeat\n')
    hot=max(0,hot-1)
    O.flush()
`;
