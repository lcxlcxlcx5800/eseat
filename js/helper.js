// 本机读日志的小助手。只读 ~/.claude/projects、~/.codex/sessions 和 ~/.gemini/antigravity*，把每一行压成很短的事件交给页面。
// 一次启动、长期驻留：先补历史，再每秒看一眼谁长大了。Perl是macOS自带的；没有就用Python 3，两份逻辑一致。
// 输出为制表符分隔： F 新文件 | E 事件 | S 进度 | K 信箱里来了一问 | k 那一问走了（1是答过了） | p 等着批准的时候，那边新起了一条命令
// 信箱是E席自己的文件夹：钩子（js/ask.js里那段）把一问放成.ask，自己守着.say那根管子；页面把回执写成.do，这里递进管子。
// 管子一直捏在这儿，E席一退，管子自己断开，钩子就走，不会有谁一直等着
export const PERL = String.raw`
use strict; use warnings; use Time::HiRes qw(sleep time); use Time::Local qw(timegm); use IO::Handle; use Fcntl;
 my ($days, $skip, $once, $box) = @ARGV; $days ||= 30; my $H = $ENV{HOME};
my $C = ($ENV{CLAUDE_CONFIG_DIR} || "$H/.claude") . "/projects"; my $X = ($ENV{CODEX_HOME} || "$H/.codex") . "/sessions";
my %rs; my @A = grep { length && !$rs{$_}++ } ($ENV{ANTIGRAVITY_HOME} || ""), map { "$H/.gemini/$_" } qw(antigravity-cli antigravity antigravity-ide);
my (%f, %known, %dc, $n); $n = 0; my $cut = time - $days * 86400;
if ($skip && open(my $s, "<", $skip)) { while (<$s>) { chomp; my ($p, $z) = split /\t/; $known{$p} = $z if defined $z; } close $s; }
my $S = qr/(?:[^"\\]|\\u[0-9a-fA-F]{4}|\\.)/;
sub ts { my $t = shift; return 0 unless $t =~ /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.(\d{1,3}))?/; my $k = "$1$2$3"; $dc{$k} = timegm(0, 0, 0, $3, $2 - 1, $1) unless exists $dc{$k}; return ($dc{$k} + $4 * 3600 + $5 * 60 + $6) * 1000 + ($7 ? $7 * 10 ** (3 - length $7) : 0); }
sub cut { my ($s, $m) = @_; return "" unless defined $s; if (length($s) > $m) { $s = substr($s, 0, $m); $s =~ s/\\(?:u[0-9a-fA-F]{0,3})?$//; $s =~ s/[\xC0-\xFF][\x80-\xBF]*$//; } $s =~ s/[\t\r\n]/ /g; return $s; }
# 收尾的话：太长就留头也留尾，尾从一句的开头算起
sub ht { my ($s) = @_; return "" unless defined $s; return cut($s, 560) if length($s) <= 560; my $z = substr($s, -260); $z = $z =~ s/^.*?(?:\xE3\x80\x82|\xEF\xBC\x81|\xEF\xBC\x9F|\\n|[.!?] )(?:\\n|[ *#>-])*//s ? $z : ""; $z =~ s/[\t\r\n]/ /g; return cut($s, 300) . ($z ne "" ? "\xE2\x80\xA6\xE2\x80\xA6 $z" : "\xE2\x80\xA6"); }
sub e { my $f = shift; print join("\t", "E", $f->{i}, map { defined $_ ? $_ : "" } @_), "\n"; }
sub arg { my ($n, $in, $l, $at) = @_; my $g = sub { my $k = shift; return $1 if $in =~ /"$k":"($S*+)/; return $1 if $k eq "file_path" && substr($l, $at) =~ /"$k":"($S{0,400})/; return undef; };
  if ($n =~ /^(?:Edit|Write|MultiEdit|NotebookEdit|Read|NotebookRead)$/) { return $g->("file_path") // $g->("notebook_path"); } if ($n eq "Bash") { my $d = $g->("description"); my $c = $g->("command"); return cut($c, 150) . ($d ? "\\u0001" . cut($d, 90) : ""); }
  return $g->("pattern") if $n =~ /^(?:Grep|Glob)$/; return $g->("url") if $n eq "WebFetch"; return $g->("query") if $n eq "WebSearch"; return $g->("description") if $n =~ /^(?:Agent|Task)$/; return $g->("skill") if $n eq "Skill"; return $g->("question") if $n eq "AskUserQuestion"; return ""; }
# 从{起到配对的}，原样切下来
sub obj { my $at = $_[1]; my $d = 0; pos($_[0]) = $at; while ($_[0] =~ /"(?:[^"\\]++|\\.)*+"|([{}])/gs) { next unless defined $1; $d += $1 eq "{" ? 1 : -1; my $n = pos($_[0]) - $at; last if $n > 40000; return substr($_[0], $at, $n) unless $d; } return ""; }
# 改了几行。Claude Code的回执里有现成的差异，新写的文件数它一共几行；行首的加减号前头一定是[或者逗号，字里的引号都带着反斜杠，不会认错
sub nl { my $n = () = $_[0] =~ /(?<!\\)(?:\\\\)*\\n/g; return $n; }
sub patch { my ($f, $t, $l, $id) = @_; my $at = index($l, '"toolUseResult":{'); return if $at < 0; my $p = index($l, '"structuredPatch":[', $at); return if $p < 0; my $z = index($l, '"originalFile":', $p); $z = length $l if $z < 0; my $s = substr($l, $p, $z - $p); my $a = () = $s =~ /[\[,]"\+/g; my $d = () = $s =~ /[\[,]"-/g; my $n = "";
  if (substr($l, $at, 60) =~ /"type":"create"/) { my $c = index($l, '"content":"', $at) + 11; my $w = $c > 11 && $c < $p ? substr($l, $c, $p - $c - 2) : ""; $a = nl($w) + ($w eq "" || $w =~ /(?<!\\)(?:\\\\)*\\n$/ ? 0 : 1); $n = "n"; } e($f, "L", $t, "", "$a,$d,$n", $id) if $a || $d || $n; }
# 提交了的，git会回一行：[分支 号] 说明
sub gits { my ($f, $t, $l, $id) = @_; return if index($l, '] ') < 0; my %s; while ($l =~ /\[[^\[\]\s"\\]+(?: \(root-commit\))? ([0-9a-f]{7,16})\] ((?:[^"\\]|\\(?![\\n]).){1,160})/g) { next if $s{$1}++; e($f, "V", $t, $1, cut($2, 120), $id); last if keys %s > 7; } }
# 换掉的一段和换上的一段，去掉头尾一样的行，剩下的才是改了的
sub lines { my @o = split /\\+n/, $_[0], -1; my @n = split /\\+n/, $_[1], -1; while (@o && @n && $o[0] eq $n[0]) { shift @o; shift @n; } while (@o && @n && $o[-1] eq $n[-1]) { pop @o; pop @n; } return (scalar @n, scalar @o); }
sub claude { my ($f, $l) = @_; my $ty = index($l, '"type":"assistant"') >= 0 ? "a" : index($l, '"type":"user"') >= 0 ? "u" : index($l, '"type":"system"') >= 0 ? "s" : "o";
  if ($ty eq "o") { if (index($l, '-title"') >= 0 || index($l, '"agent-name"') >= 0) { e($f, "N", 0, cut($1, 160), "") if $l =~ /"(?:customTitle|agentName)":"($S*+)"/; e($f, "N", 0, cut($1, 160), "ai") if $l =~ /"aiTitle":"($S*+)"/; } elsif (substr($l, 0, 600) =~ /"type":"call-started"/ && $l =~ /"toolUseId":"([^"]*)"/) { my $i = $1; if ($l =~ /"timestamp":"([^"]{10,40})"/) { $f->{cs} = 1; e($f, "S", ts($1), $i); } } return; }
  return if index($l, '"isSidechain":true') >= 0; my $t = $l =~ /"timestamp":"([^"]{10,40})"/ ? ts($1) : 0; return unless $t;
  if (!$f->{cwd} && $l =~ /"cwd":"($S*+)"/) { my $cw = $1; my $en = $l =~ /"entrypoint":"([^"]*)"/ ? $1 : ""; e($f, "M", $t, $cw, $en); $f->{cwd} = 1; }
  if ($ty eq "u") {
    if (index($l, '"type":"tool_result"') >= 0) { my $id = $l =~ /"tool_use_id":"([^"]*)"/ ? $1 : ""; my $bad = index($l, '"is_error":true') >= 0; if (!$bad) { patch($f, $t, $l, $id); gits($f, $t, $l, $id); } e($f, "R", $t, $bad ? "e" : "", $id); return; }
    my $x = $l =~ /"role":"user","content":"($S{0,260})/ ? $1 : $l =~ /"type":"text","text":"($S{0,260})/ ? $1 : ""; my $fl = "";
    $fl .= "c" if index($l, '"isCompactSummary":true') >= 0; $fl .= "s" if index($l, '"isMeta":true') >= 0; $fl .= "i" if $x =~ /^\[Request interrupted/; $fl .= "k" if $x =~ /^<(?:command|local-command|bash|task-notification)/; e($f, "P", $t, cut($x, 240), $fl); return; }
  if ($ty eq "s") { my $u = $l =~ /"subtype":"([^"]*)"/ ? $1 : ""; if ($u eq "turn_duration") { my $du = $l =~ /"durationMs":(\d+)/ ? "$1" : 0; my $pb = $l =~ /"pendingBackgroundAgentCount":(\d+)/ ? "$1" : 0; e($f, "D", $t, $du, $pb); } elsif ($u eq "stop_hook_summary") { e($f, "H", $t) unless index($l, '"preventedContinuation":true') >= 0; } elsif ($u eq "compact_boundary") { e($f, "C", $t); } return; }
  if ($l =~ /"model":"([^"<]+)"/ && $1 ne ($f->{model} || "")) { $f->{model} = $1; e($f, "G", $t, $1); }
  if (index($l, '"isApiErrorMessage":true') >= 0) { e($f, "X", $t, cut($l =~ /"type":"text","text":"($S{0,260})/ ? $1 : "", 240)); return; }
  if ($l =~ /"id":"(msg_[^"]+)"/ && $1 ne ($f->{mid} || "")) { $f->{mid} = $1; e($f, "K", $t, $1) if $l =~ /"output_tokens":(\d+)/; my $u = 0; for my $k ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens") { $u += $1 if $l =~ /"$k":(\d+)/; } e($f, "U", $t, $u, 0) if $u; }
  my $stop = $l =~ /"stop_reason":"([^"]*)"/ ? $1 : ""; my $hit = 0;
  while ($l =~ /"type":"tool_use","id":"([^"]*)","name":"([^"]*)","input":\{/g) { my ($id, $nm, $at) = ($1, $2, pos $l); $hit = 1; e($f, "T", $t, $nm, cut(arg($nm, substr($l, $at, 1600), $l, $at), 300), $id); if ($nm eq "AskUserQuestion") { my $j = $l; my $o = obj($j, $at - 1); e($f, "Q", $t, $o, $id) if $o ne ""; } }
  my $x = $l =~ /"type":"text","text":"((?:[^"\\]++|\\.)*+)"/s ? $1 : ""; e($f, "A", $t, $stop, $stop eq "" || $stop eq "tool_use" ? cut($x, 240) : ht($x)) if !$hit || $x ne ""; }
sub codex { my ($f, $l) = @_; return unless $l =~ /^\{"timestamp":"([^"]+)"(?:,"ordinal":\d+)?,"type":"([a-z_]+)"/; my ($t, $ty) = (ts($1), $2); return unless $t;
  if ($ty eq "session_meta") { my $src = $l =~ /"source":"([^"]*)"/ ? $1 : index($l, '"source":{') >= 0 ? "sub" : ""; e($f, "M", $t, $1, $src) if $l =~ /"cwd":"($S*+)"/; return; }
  if ($ty eq "turn_context") { if ($l =~ /"model":"([^"]+)"/ && $1 ne ($f->{model} || "")) { $f->{model} = $1; e($f, "G", $t, $1); } return; }
  return unless $l =~ /"payload":\{"type":"([A-Za-z_]+)"/; my $p = $1;
  if ($ty eq "event_msg") {
    if ($p eq "task_started" || $p eq "turn_started") { e($f, "B", $t); } elsif ($p eq "task_complete" || $p eq "turn_complete") { e($f, "A", $t, "end_turn", ht($l =~ /"last_agent_message":"((?:[^"\\]++|\\.)*+)"/s ? $1 : "")); e($f, "D", $t, $l =~ /"duration_ms":(\d+)/ ? $1 : 0, 0); }
    elsif ($p eq "turn_aborted") { e($f, "P", $t, "", "i"); } elsif ($p eq "user_message") { e($f, "P", $t, cut($l =~ /"message":"($S{0,260})/ ? $1 : "", 240), ""); }
    elsif ($p eq "context_compacted") { e($f, "C", $t); } elsif ($p eq "token_count") { e($f, "K", $t, $1) if $l =~ /"total_token_usage":\{[^}]*"output_tokens":(\d+)/; if ($l =~ /"last_token_usage":\{[^}]*"total_tokens":(\d+)/) { my $u = "$1"; my $w = $l =~ /"model_context_window":(\d+)/ ? "$1" : 0; e($f, "U", $t, $u, $w) if $u > 0; } }
    elsif ($p eq "item_completed" && $l =~ /"item":\{"type":"UserMessage"/) { e($f, "P", $t, cut($l =~ /"text":"($S{0,260})/ ? $1 : "", 240), ""); } return; }
  if ($ty eq "response_item") {
    if ($p eq "function_call") { my $nm = $l =~ /"name":"([^"]*)"/ ? $1 : "tool"; my $a = $l =~ /"arguments":"($S{0,420})/ ? $1 : ""; e($f, "T", $t, "cx:$nm", cut($a, 400), $l =~ /"call_id":"([^"]*)"/ ? $1 : ""); }
    elsif ($p eq "custom_tool_call") { my $nm = $l =~ /"name":"([^"]*)"/ ? $1 : "tool"; my $id = $l =~ /"call_id":"([^"]*)"/ ? $1 : ""; my $any = 0; while ($l =~ /\*\*\* (Update|Add|Delete) File: ((?:[^"\\\n]|\\(?!n).)+)/g) { my ($k, $pt, $q) = ($1, cut($2, 300), pos $l); $any = 1; e($f, "T", $t, "Edit", $pt, $id); my $s = substr($l, $q); $s =~ s/\\n\*\*\* (?:(?:Update|Add|Delete) File:|End Patch).*//s; my $a = () = $s =~ /(?<!\\)\\n\+/g; my $d = () = $s =~ /(?<!\\)\\n-/g; e($f, "L", $t, $pt, "$a,$d," . ($k eq "Add" ? "n" : ""), $id); } e($f, "T", $t, "cx:$nm", cut($l =~ /"input":"($S{0,420})/ ? $1 : "", 400), $id) unless $any; }
    elsif ($p eq "local_shell_call") { e($f, "T", $t, "Bash", cut($l =~ /"command":\["($S{0,200})/ ? $1 : "", 200), $l =~ /"call_id":"([^"]*)"/ ? $1 : ""); } elsif ($p eq "web_search_call") { e($f, "T", $t, "WebSearch", cut($l =~ /"query":"($S{0,200})/ ? $1 : "", 200), ""); e($f, "R", $t, "", ""); }
    elsif ($p =~ /_output$/) { my $bad = $l =~ /exited with code [1-9]|\\"exit_code\\":\s*[1-9]|"success":false/ ? "e" : ""; my $id = $l =~ /"call_id":"([^"]*)"/ ? $1 : ""; gits($f, $t, $l, $id) unless $bad; e($f, "R", $t, $bad, $id); } return; } }
# Antigravity：一行是一步。模型这一步的时间只记了开头，结束要等下一步开始（最后一步看文件的修改时间）；工具那一步自己写着起止
sub zoned { my $x = shift; return 0 unless $x =~ /^([0-9T:.\-]{19,}?)(?:Z|([+-])(\d\d):(\d\d))/; my $t = ts($1); return 0 unless $t; return $t - ($2 ? ($2 eq "-" ? -1 : 1) * ($3 * 60 + $4) * 60000 : 0); }
sub agarg { my ($n, $a) = @_; my $g = sub { for my $k (@_) { return $a->{$k} if defined $a->{$k} && length $a->{$k}; } return ""; };
  if ($n eq "run_command") { my $d = $g->("toolSummary", "Description"); return cut($g->("CommandLine"), 150) . ($d ne "" ? "\\u0001" . cut($d, 90) : ""); }
  return $g->("query", "Query", "Url", "url") if $n =~ /web|url|browser/; return $g->("Query", "Pattern", "query", "pattern") if $n =~ /grep|find|search/; return $g->("ServerName") . " " . $g->("ToolName") if $n eq "call_mcp_tool";
  if ($n eq "invoke_subagent") { return $g->("Subagents") =~ /\\"Role\\":\s*\\"((?:[^"\\]|\\\\.)*)/ ? $1 : ""; } if ($n eq "ask_question") { return $g->("questions") =~ /\\"question\\":\s*\\"((?:[^"\\]|\\\\.)*)/ ? $1 : ""; }
  return $g->("Path", "AbsolutePath", "TargetFile", "DirectoryPath", "SearchPath", "Prompt", "Action"); }
sub agdone { my ($f, $e) = @_; my $h = delete $f->{hold} or return; my ($t, $n, $l, $ss) = @$h; my $out = $l =~ /"output_tokens":(\d+)/ ? "$1" : 0; $e = $t + 1000 + $out * 7 unless $e; $e = $t if $e < $t;
  if ($ss =~ /^CANCEL/) { e($f, "P", $e, "", "i"); return; }
  if ($l =~ /"model":"([^"]+)"/ && $1 ne ($f->{model} || "")) { $f->{model} = $1; e($f, "G", $t, $1); }
  e($f, "K", $e, $out) if $out; my $u = 0; for my $k ("input_tokens", "cache_read_tokens") { $u += $1 if $l =~ /"$k":(\d+)/; } e($f, "U", $e, $u, ($f->{model} || "") =~ /gemini/i ? 1048576 : 0) if $u;
  my $at = index($l, '"tool_calls":['); my $i = 0;
  if ($at >= 0) { pos($l) = $at; while ($l =~ /\{"name":"([^"]*)","args":\{/gc) { my $nm = $1; my %a; while ($l =~ /\G,?"([A-Za-z_]+)":(?:"([^"\\]*+(?:\\.[^"\\]*+)*+)"|([^",{}\[\]]+))/gc) { my ($k, $v) = ($1, defined $2 ? $2 : $3); $a{$k} = $k =~ /^(?:CodeContent|Content|Replacement(?:Content)?|Target(?:Content)?)$/ ? $v : substr($v, 0, 700); } $i++; $f->{cmd}{$n + $i} = 1 if $nm eq "run_command"; e($f, "T", $e, "ag:$nm", cut(agarg($nm, \%a), 300), $n + $i); my $w = $a{CodeContent} // $a{Content}; my $x = $a{ReplacementContent} // $a{Replacement};
    if ($nm =~ /^(?:edit_file|replace_file_content)$/ && defined $x) { my ($p, $q) = lines($a{TargetContent} // $a{Target} // "", $x); e($f, "L", $e, "", "$p,$q,", $n + $i); } elsif ($nm =~ /^write/ && defined $w) { $w =~ s/(?:\\+n)?(?:\\?")?$//; my $p = () = $w =~ /\\+n/g; e($f, "L", $e, "", ($p + 1) . ",0," . (($a{Overwrite} // "") =~ /false/i ? "n" : ""), $n + $i); } } }
  my $x = $l =~ /"content":"((?:[^"\\]++|\\.)*+)"/s ? $1 : ""; return if $i && $x eq ""; e($f, "A", $e, $i ? "" : "end_turn", $i ? cut($x, 240) : ht($x)); my $bg = keys %{ $f->{bg} || {} }; if (!$i && ($bg || $f->{hb})) { $f->{hb} = $bg; e($f, "D", $e, 0, $bg); } }
sub agy { my ($f, $l) = @_; my $h = substr($l, 0, 500); return unless $h =~ /"step_index":"?(\d+)/; my $n = $1; return if defined $f->{st} && $n <= $f->{st} && !($f->{run} && delete $f->{run}{$n});
  my $src = $h =~ /"source":"([A-Z_]+)"/ ? $1 : ""; my $ty = $h =~ /"type":"([A-Z_]+)"/ ? $1 : ""; my $ss = $h =~ /"status":"([A-Z_]+)"/ ? $1 : "DONE"; my $t = $h =~ /"created_at":"([^"]+)"/ ? ts($1) : 0; return unless $t && $ty;
  my $pl = $ty eq "PLANNER_RESPONSE"; return if $pl && $ss !~ /^(?:DONE|ERROR|CANCEL)/; my $us = $ty eq "USER_INPUT" || $ty eq "REQUEST"; $f->{st} = $n if !defined $f->{st} || $n > $f->{st}; agdone($f, $us ? 0 : $t); agmeta($f, $t) unless $f->{ent};
  if ($pl) { for my $k (sort { $a <=> $b } keys %{ $f->{run} || {} }) { e($f, "R", $t, "", $k); $f->{bg}{$k} = 1 if $f->{cmd}{$k}; } $f->{run} = {}; $f->{hold} = [$t, $n, $l, $ss]; return; }
  if ($us) { $l =~ s/<(orca[a-z_-]*)>.*?<\/\1>|\[Orca: [^\]"]*\]//gs; my $x = $l =~ /"content":"\s*(?:<USER_REQUEST>)?(?:\\n|\s)*($S{0,260})/ ? $1 : ""; $x =~ s/(?:\\n|\s)*<\/USER_REQUEST>.*//s; $f->{bg} = {}; if ($f->{ent} eq "sub") { $f->{ent} = ""; agmeta($f, $t); } e($f, "P", $t, cut($x, 240), ""); return; }
  if ($ty eq "SYSTEM_MESSAGE") { if (!$n) { $f->{ent} = "sub"; e($f, "M", $t, "", "sub"); } delete $f->{bg}{$1} while $l =~ /Task id \\"[^"\\]*?task-(\d+)\\" (?:finished|was cancell?ed|failed|timed out)/g; return; }
  if ($ty eq "CHECKPOINT") { e($f, "C", $t); return; }
  if ($ty eq "ERROR_MESSAGE") { my $x = $l =~ /"(?:error|content)":"($S{0,260})/ ? $1 : ""; $x =~ /attempt \d/ ? e($f, "R", $t, "e", "") : e($f, "X", $t, cut($x, 240)); return; }
  return unless $src eq "MODEL"; if ($ss =~ /^(?:RUNNING|PENDING|GENERATING)/) { $f->{run}{$n} = 1; return; } if ($ss =~ /WAIT/) { e($f, "T", $t, "ag:ask_permission", "", $n); $f->{run}{$n} = 1; return; }
  my $w = $l =~ /Completed At: ([0-9T:.\-]{19,}?(?:Z|[+-]\d\d:\d\d))/ ? zoned($1) : 0; my $bad = $ss =~ /^(?:ERROR|CANCEL)/ || ($f->{cmd}{$n} && substr($l, 0, 1500) =~ /exit(?:ed with)? code:? ?-?[1-9]/i); gits($f, $w || $t, $l, $n) if $f->{cmd}{$n} && !$bad; e($f, "R", $w || $t, $bad ? "e" : "", $n); }
# 文件夹不在日志里，在它旁边的数据库里：只把文件当字节读，不打开数据库。正在跑的会话先看-wal
sub agmeta { my ($f, $t) = @_; my ($R, $id) = $f->{p} =~ m{^(.*)/brain/([^/]+)/} or return; my $c = "";
  for my $x ("-wal", "") { last if $c ne ""; open(my $h, "<", "$R/conversations/$id.db$x") or next; binmode $h; my $b = ""; read $h, $b, 6000000; close $h; while ($b =~ /main\x0a(?:[\x80-\xff][\x01-\x7f]|[\x01-\x7f])\x0a([\x80-\xff][\x01-\x7f]|[\x01-\x7f])(?=file:\/\/)/gs) { my @q = map { ord } split //, $1; $c = substr($b, pos $b, @q > 1 ? ($q[0] & 127) | ($q[1] << 7) : $q[0]); } }
  $c =~ s{^file://}{}; $c =~ s/%([0-9A-Fa-f]{2})/chr hex $1/ge; $c =~ s{(?<=.)/+$}{}; if ($c ne "" && $c !~ /[\x00-\x1f]/) { $f->{cwd} = 1; $c =~ s/(["\\])/\\$1/g; } else { return if $f->{ent}; $c = ""; }
  $f->{ent} ||= $R =~ m{/([^/]+)$} ? $1 : "antigravity"; e($f, "M", $t, $c, $f->{ent}); }
my (%tm); sub agname { for my $R (@A) { my $q = "$R/cache/conversation_metadata.json"; my @s = stat $q or next; next if ($tm{$q} || 0) == $s[9] && !$tm{new}; $tm{$q} = $s[9]; next if $s[7] > 2e7; open(my $h, "<", $q) or next; binmode $h; local $/; my $b = <$h>; close $h;
  for my $f (values %f) { next unless $f->{k} eq "g" && index($f->{p}, "$R/brain/") == 0; my ($id) = $f->{p} =~ m{/brain/([^/]+)/}; next unless $b =~ /"\Q$id\E"\s*:\s*\{\s*"summary"\s*:\s*\{[^{}]{0,400}?"Title"\s*:\s*"($S{1,200})"/; next if $1 eq ($f->{nm} || ""); $f->{nm} = $1; e($f, "N", 0, cut($1, 160), "ai"); } } $tm{new} = 0; }
sub feed { my $f = shift; my $z = -s $f->{p}; return 0 unless defined $z; $f->{o} = 0 if $z < $f->{o}; return 0 if $z == $f->{o}; open(my $h, "<", $f->{p}) or return 0; binmode $h; seek $h, $f->{o}, 0; my $go = { c => \&claude, x => \&codex, g => \&agy }->{ $f->{k} };
  while (defined(my $l = <$h>)) { last unless substr($l, -1) eq "\n"; $f->{o} += length $l; $go->($f, $l); } close $h; if ($f->{hold}) { my @s = stat $f->{p}; agdone($f, @s ? int($s[9] * 1000) : 0); } agmeta($f, 0) if $f->{k} eq "g" && !$f->{cwd} && ($f->{try} = ($f->{try} || 0) + 1) < 40; $f->{seen} = time; return 1; }
sub find { my $all = shift; my @r; my $now = time; my $add = sub { my ($k, $p) = @_; return if $f{$p}; my @s = stat $p; return unless @s && $s[9] >= $cut && $s[7] > 0; return if defined $known{$p} && $known{$p} == $s[7] && $s[9] < $now - 7200; push @r, [$k, $p, $s[7], $s[9]]; };
  if (opendir(my $d, $C)) { for my $q (sort grep { !/^\./ } readdir $d) { next unless -d "$C/$q"; opendir(my $g, "$C/$q") or next; for (grep { /\.jsonl$/ } readdir $g) { $add->("c", "$C/$q/$_"); } closedir $g; } closedir $d; }
  my $dn = $all ? $days + 3 : 3; my %u; for my $i (-1 .. $dn) { my @g = localtime($now - $i * 86400); my $q = sprintf("%s/%04d/%02d/%02d", $X, $g[5] + 1900, $g[4] + 1, $g[3]); next if $u{$q}++; opendir(my $g2, $q) or next; for (grep { /\.jsonl$/ } readdir $g2) { $add->("x", "$q/$_"); } closedir $g2; } for my $R (@A) { opendir(my $g3, "$R/brain") or next; for (grep { /^[0-9a-fA-F]{8}-/ } readdir $g3) { $add->("g", "$R/brain/$_/.system_generated/logs/transcript.jsonl"); } closedir $g3; } return sort { $b->[3] <=> $a->[3] } @r; }
sub take { my ($k, $p, $z, $m) = @{ $_[0] }; my $f = { k => $k, p => $p, o => 0, i => $n++, seen => $m }; $f{$p} = $f; $tm{new} = 1 if $k eq "g"; (my $q = $p) =~ s/[\t\n]/ /g; print join("\t", "F", $f->{i}, $k, $q, $z, int $m), "\n"; feed($f); my @s = stat $p; print join("\t", "Z", $f->{i}, $f->{o}, @s ? int $s[9] : 0), "\n"; }
my @a = find(1); my $tot = @a; my $i = 0; print "S\tstart\t$tot\n"; for (@a) { take($_); $i++; if ($i % 5 == 0 || $i == $tot) { print "S\tprog\t$i\t$tot\n"; STDOUT->flush; } } agname(); print "S\tready\t$tot\n"; STDOUT->flush; exit 0 if $once;
# 信箱：来了一问就捏住它的管子，报上去；有了回执就递进去；那头走了也报一声。
# 只归一个助手管，谁最后来归谁：同时开着两份E席，两边都捏着同一根管子，答案递进去了那头也等不到头。管着的那个走了，剩下的接过来
sub sign { if (open(my $h, ">", "$box/on.$$")) { print $h "$$\n"; close $h; rename "$box/on.$$", "$box/on"; } } sub mine { my $p = ""; if (open(my $h, "<", "$box/on")) { $p = <$h>; close $h; } $p = "" unless defined $p; $p =~ s/\D//g; return 1 if $p eq $$; return 0 if length $p && kill(0, $p); sign(); return 1; }
my %ask; sub quit { if ($box && open(my $h, "<", "$box/on")) { my $p = <$h>; close $h; unlink "$box/on" if ($p || 0) == $$; } exit 0; } sub ls { opendir(my $d, $box) or return (); my @l = readdir $d; closedir $d; return @l; }
if ($box) { $SIG{PIPE} = "IGNORE"; $SIG{TERM} = $SIG{INT} = $SIG{HUP} = \&quit; mkdir $box, 0700; chmod 0700, $box; for (ls()) { unlink "$box/$_" if /^(\d+)-\d+\./ && !kill(0, $1); } sign(); }
sub box { for (mine() ? sort(ls()) : ()) { next unless /^(\d+-\d+)\.ask$/ && !$ask{$1}; my $id = $1; sysopen(my $w, "$box/$id.say", O_WRONLY | O_NONBLOCK) or next; fcntl($w, F_SETFL, fcntl($w, F_GETFL, 0) & ~O_NONBLOCK); rename("$box/$id.ask", "$box/$id.got") or next; open(my $h, "<", "$box/$id.got") or next; binmode $h; my $b = ""; read $h, $b, 60001; my $at = int((Time::HiRes::stat($h))[9] * 1000); close $h; $ask{$id} = { w => $w, t => time, b => $b =~ /"tool_name":"Bash"/ ? 1 : 0, f => $b =~ /"transcript_path":"([^"]*)"/ ? $1 : "" }; unlink "$box/$id.got"; my $w1 = length($b) > 60000 ? 0 : 1; $b = cut($b, 60000); $b =~ s/ +$//; print "K\t$id\t$w1\t$at\t$b\n"; }
  for my $id (sort keys %ask) { my ($p) = $id =~ /^(\d+)/; if (open(my $h, "<", "$box/$id.do")) { local $/; my $b = <$h>; close $h; next unless defined $b && $b =~ /\n\z/; unlink "$box/$id.do"; my $w = (delete $ask{$id})->{w}; my $o = $b =~ /\S/ ? 1 : 0; if ($o) { my $n = 0; while ($n < length $b) { my $c = syswrite($w, $b, length($b) - $n, $n); last unless $c; $n += $c; } $o = 0 if $n < length $b; } close $w; print "k\t$id\t$o\n"; } elsif (!kill(0, $p)) { close((delete $ask{$id})->{w}); unlink "$box/$id.say"; print "k\t$id\t0\n"; } } }
# 老版本的Claude Code不记“开始跑了”那一行：你在终端里点了Yes，只能看它名下是不是新起了一条命令。等久了就看得稀一点
sub kids { my @i = grep { my $a = $ask{$_}; $a->{b} && !($f{ $a->{f} } && $f{ $a->{f} }{cs}) && (!$a->{s} || $_[0] && $_[0] % (time - $a->{t} > 600 ? 10 : 2) == 0) } sort keys %ask; return unless @i; open(my $h, "-|", "/bin/ps", "-axo", "pid=,ppid=,args=") or return; my (%pp, %ar); while (<$h>) { ($pp{$1}, $ar{$1}) = ($2, $3) if /^\s*(\d+)\s+(\d+)\s+(.*)/; } close $h;
  for my $id (@i) { my ($p) = $id =~ /^(\d+)/; my $c = $pp{$p} or next; my $old = $ask{$id}{s}; my %n; for my $q (sort keys %pp) { next unless $pp{$q} == $c && index($ar{$q}, "shell-snapshots") >= 0; $n{$q} = 1; print "p\t$id\t" . cut($ar{$q}, 3000) . "\n" if $old && !$old->{$q}; } $ask{$id}{s} = \%n; } }
my $k = 0; my $hot = 0; my $ppid = getppid(); while (1) { if ($box && %ask) { for (1 .. 4) { sleep 0.25; box(); STDOUT->flush; } kids($k); } else { sleep 1.0; if ($box) { box(); kids(0); } } quit() if getppid() != $ppid; $k++; my $now = time; for my $f (values %f) { next if $now - $f->{seen} > 3 * 86400; next if $now - $f->{seen} > 3600 && $k % 6; $hot = 4 if feed($f); } for ($k % 3 == 0 ? find(0) : ()) { take($_); $hot = 4; } agname() if $k % 3 == 0; print "S\tbeat\n" if $k % 10 == 0 || $hot-- > 0; $hot = 0 if $hot < 0; STDOUT->flush; }
`;

export const PYTHON = String.raw`
import os,re,sys,time,calendar,fcntl,signal,subprocess
days=float(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1] else 30; skip=sys.argv[2] if len(sys.argv)>2 else ''; once=len(sys.argv)>3 and sys.argv[3]; box=sys.argv[4] if len(sys.argv)>4 else ''
H=os.environ.get('HOME','');C=(os.environ.get('CLAUDE_CONFIG_DIR') or H+'/.claude')+'/projects';X=(os.environ.get('CODEX_HOME') or H+'/.codex')+'/sessions'
A=list(dict.fromkeys([x for x in [os.environ.get('ANTIGRAVITY_HOME')] if x]+[H+'/.gemini/'+x for x in ('antigravity-cli','antigravity','antigravity-ide')]))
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
def ht(s):
    if s is None: return b''
    if len(s)<=560: return cut(s,560)
    z,k=re.subn(rb'^.*?(?:\xE3\x80\x82|\xEF\xBC\x81|\xEF\xBC\x9F|\\n|[.!?] )(?:\\n|[ *#>-])*',b'',s[-260:],count=1,flags=re.S); z=re.sub(rb'[\t\r\n]',b' ',z) if k else b''
    return cut(s,300)+b'\xE2\x80\xA6'+(b'\xE2\x80\xA6 '+z if z else b'')
def b(x): return x if isinstance(x,bytes) else str(x).encode()
def e(f,*a): O.write(b'\t'.join([b'E',b(f['i'])]+[b(x) if x is not None else b'' for x in a])+b'\n')
def g1(p,l,at=0):
    m=p.search(l,at); return m[1] if m else None
R={k:rx(v) for k,v in dict(ts=rb'"timestamp":"([^"]{10,40})"',cwd=rb'"cwd":"($S*)"',ent=rb'"entrypoint":"([^"]*)"',tid=rb'"tool_use_id":"([^"]*)"',cs=rb'"toolUseId":"([^"]*)"',uc=rb'"role":"user","content":"($S{0,260})',tx=rb'"type":"text","text":"($S{0,260})',sub=rb'"subtype":"([^"]*)"',dur=rb'"durationMs":(\d+)',pb=rb'"pendingBackgroundAgentCount":(\d+)',model=rb'"model":"([^"<]+)"',mid=rb'"id":"(msg_[^"]+)"',ot=rb'"output_tokens":(\d+)',stop=rb'"stop_reason":"([^"]*)"',tu=rb'"type":"tool_use","id":"([^"]*)","name":"([^"]*)","input":\{',ct=rb'"(?:customTitle|agentName)":"($S*)"',at=rb'"aiTitle":"($S*)"',
 xh=rb'^\{"timestamp":"([^"]+)"(?:,"ordinal":\d+)?,"type":"([a-z_]+)"',src=rb'"source":"([^"]*)"',pt=rb'"payload":\{"type":"([A-Za-z_]+)"',lam=rb'"last_agent_message":"($S{0,260})',dms=rb'"duration_ms":(\d+)',msg=rb'"message":"($S{0,260})',tot=rb'"total_token_usage":\{[^}]*"output_tokens":(\d+)',text=rb'"text":"($S{0,260})',name=rb'"name":"([^"]*)"',args=rb'"arguments":"($S{0,420})',cid=rb'"call_id":"([^"]*)"',inp=rb'"input":"($S{0,420})',pf=rb'\*\*\* (Update|Add|Delete) File: ((?:[^"\\\n]|\\(?!n).)+)',cmd=rb'"command":\["($S{0,200})',q=rb'"query":"($S{0,200})',bad=rb'exited with code [1-9]|\\"exit_code\\":\s*[1-9]|"success":false').items()}
ALL={k:re.compile(v+rb'((?:[^"\\]+|\\.)*)"',re.S) for k,v in dict(tx=rb'"type":"text","text":"',lam=rb'"last_agent_message":"',con=rb'"content":"').items()}
KA={k:rx(b'"'+k.encode()+rb'":"($S*)') for k in ['file_path','notebook_path','command','description','pattern','url','query','skill','question']}; FP=rx(rb'"file_path":"($S{0,400})')
def arg(nm,l,at):
    s=l[at:at+1600]; g=lambda k: g1(KA[k],s)
    if nm in (b'Edit',b'Write',b'MultiEdit',b'NotebookEdit',b'Read',b'NotebookRead'):
        v=g('file_path'); v=v if v is not None else g1(FP,l,at); return v if v is not None else g('notebook_path')
    if nm==b'Bash':
        d=g('description'); return cut(g('command'),150)+((b'\\u0001'+cut(d,90)) if d else b'')
    k={b'Grep':'pattern',b'Glob':'pattern',b'WebFetch':'url',b'WebSearch':'query',b'Agent':'description',b'Task':'description',b'Skill':'skill',b'AskUserQuestion':'question'}.get(nm); return g(k) if k else b''
# 从{起到配对的}，原样切下来
OBJ=re.compile(rb'"(?:[^"\\]+|\\.)*"|([{}])',re.S)
def obj(l,at):
    d=0
    for m in OBJ.finditer(l,at):
        if m[1] is None: continue
        d+=1 if m[1]==b'{' else -1
        if m.end()-at>40000: break
        if not d: return l[at:m.end()]
    return b''
# 改了几行，提交了哪几笔：和上面Perl那份一样
NL=re.compile(rb'(?<!\\)(?:\\\\)*\\n'); TAIL=re.compile(rb'(?<!\\)(?:\\\\)*\\n$'); PLUS=re.compile(rb'[\[,]"\+'); LESS=re.compile(rb'[\[,]"-'); GIT=re.compile(rb'\[[^\[\]\s"\\]+(?: \(root-commit\))? ([0-9a-f]{7,16})\] ((?:[^"\\]|\\(?![\\n]).){1,160})',re.S)
def patch(f,t,l,i):
    at=l.find(b'"toolUseResult":{'); p=l.find(b'"structuredPatch":[',at) if at>=0 else -1
    if p<0: return
    z=l.find(b'"originalFile":',p); s=l[p:z if z>=0 else len(l)]; a=len(PLUS.findall(s)); d=len(LESS.findall(s)); n=''
    if b'"type":"create"' in l[at:at+60]:
        c=l.find(b'"content":"',at)+11; w=l[c:p-2] if 11<c<p else b''; a=len(NL.findall(w))+(0 if not w or TAIL.search(w) else 1); n='n'
    if a or d or n: e(f,'L',t,'','%d,%d,%s'%(a,d,n),i)
def gits(f,t,l,i):
    if b'] ' not in l: return
    s=set()
    for m in GIT.finditer(l):
        if m[1] in s: continue
        s.add(m[1]); e(f,'V',t,m[1],cut(m[2],120),i)
        if len(s)>7: break
def lines(o,n):
    o=re.split(rb'\\+n',o) if o else []; n=re.split(rb'\\+n',n) if n else []
    while o and n and o[0]==n[0]: o.pop(0); n.pop(0)
    while o and n and o[-1]==n[-1]: o.pop(); n.pop()
    return len(n),len(o)
def claude(f,l):
    ty='a' if b'"type":"assistant"' in l else 'u' if b'"type":"user"' in l else 's' if b'"type":"system"' in l else 'o'
    if ty=='o':
        if b'-title"' in l or b'"agent-name"' in l:
            v=g1(R['ct'],l)
            if v is not None: e(f,'N',0,cut(v,160),'')
            v=g1(R['at'],l)
            if v is not None: e(f,'N',0,cut(v,160),'ai')
        elif b'"type":"call-started"' in l[:600]:
            i=g1(R['cs'],l); v=g1(R['ts'],l)
            if i is not None and v: f['cs']=1; e(f,'S',ts(v),i)
        return
    if b'"isSidechain":true' in l: return
    v=g1(R['ts'],l); t=ts(v) if v else 0
    if not t: return
    if not f.get('cwd'):
        v=g1(R['cwd'],l)
        if v is not None: f['cwd']=1; e(f,'M',t,v,g1(R['ent'],l) or b'')
    if ty=='u':
        if b'"type":"tool_result"' in l:
            i=g1(R['tid'],l) or b''; bad=b'"is_error":true' in l
            if not bad: patch(f,t,l,i); gits(f,t,l,i)
            e(f,'R',t,'e' if bad else '',i); return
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
    for m in R['tu'].finditer(l):
        hit=1; e(f,'T',t,m[2],cut(arg(m[2],l,m.end()),300),m[1])
        if m[2]==b'AskUserQuestion':
            o=obj(l,m.end()-1)
            if o: e(f,'Q',t,o,m[1])
    x=g1(R['tx'],l) or b''
    if not hit or x: e(f,'A',t,stop,cut(x,240) if stop in (b'',b'tool_use',None) else ht(g1(ALL['tx'],l) or b''))
CU=[re.compile(b'"%s":(\\d+)'%k) for k in (b'input_tokens',b'cache_read_input_tokens',b'cache_creation_input_tokens')]; LU=re.compile(rb'"last_token_usage":\{[^}]*"total_tokens":(\d+)'); MW=re.compile(rb'"model_context_window":(\d+)')
PEND=re.compile(rb'\\n\*\*\* (?:(?:Update|Add|Delete) File:|End Patch).*',re.S); PA=re.compile(rb'(?<!\\)\\n\+'); PD=re.compile(rb'(?<!\\)\\n-')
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
        elif p in (b'task_complete',b'turn_complete'): e(f,'A',t,'end_turn',ht(g1(ALL['lam'],l) or b'')); e(f,'D',t,g1(R['dms'],l) or 0,0)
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
            for m in R['pf'].finditer(l):
                a=1; pt=cut(m[2],300); e(f,'T',t,'Edit',pt,cid); s=PEND.sub(b'',l[m.end():],count=1); e(f,'L',t,pt,'%d,%d,%s'%(len(PA.findall(s)),len(PD.findall(s)),'n' if m[1]==b'Add' else ''),cid)
            if not a: e(f,'T',t,b'cx:'+(g1(R['name'],l) or b'tool'),cut(g1(R['inp'],l) or b'',400),cid)
        elif p==b'local_shell_call': e(f,'T',t,'Bash',cut(g1(R['cmd'],l) or b'',200),cid)
        elif p==b'web_search_call': e(f,'T',t,'WebSearch',cut(g1(R['q'],l) or b'',200),''); e(f,'R',t,'','')
        elif p.endswith(b'_output'):
            bad=R['bad'].search(l)
            if not bad: gits(f,t,l,cid)
            e(f,'R',t,'e' if bad else '',cid)
# Antigravity：一行是一步。模型这一步的时间只记了开头，结束要等下一步开始（最后一步看文件的修改时间）；工具那一步自己写着起止
ZN=re.compile(rb'([0-9T:.\-]{19,}?)(?:Z|([+-])(\d\d):(\d\d))'); ESC=rb'[^"\\]*(?:\\.[^"\\]*)*'
AP=re.compile(rb',?"([A-Za-z_]+)":(?:"('+ESC+rb')"|([^",{}\[\]]+))',re.S); AT=re.compile(rb'\{"name":"([^"]*)","args":\{'); ROLE=re.compile(rb'\\"Role\\":\s*\\"((?:[^"\\]|\\\\.)*)'); QUES=re.compile(rb'\\"question\\":\s*\\"((?:[^"\\]|\\\\.)*)')
AR={k:rx(v) for k,v in dict(st=rb'"step_index":"?(\d+)',src=rb'"source":"([A-Z_]+)"',ty=rb'"type":"([A-Z_]+)"',ss=rb'"status":"([A-Z_]+)"',ca=rb'"created_at":"([^"]+)"',model=rb'"model":"([^"]+)"',it=rb'"input_tokens":(\d+)',ct=rb'"cache_read_tokens":(\d+)',tx=rb'"content":"($S{0,260})',us=rb'"content":"\s*(?:<USER_REQUEST>)?(?:\\n|\s)*($S{0,260})',er=rb'"(?:error|content)":"($S{0,260})',task=rb'Task id \\"[^"\\]*?task-(\d+)\\" (?:finished|was cancell?ed|failed|timed out)',ends=rb'Completed At: ([0-9T:.\-]{19,}?(?:Z|[+-]\d\d:\d\d))').items()}
WS=re.compile(rb'main\x0a(?:[\x80-\xff][\x01-\x7f]|[\x01-\x7f])\x0a([\x80-\xff][\x01-\x7f]|[\x01-\x7f])(?=file://)',re.S)
ORC=re.compile(rb'<(orca[a-z_-]*)>.*?</\1>|\[Orca: [^\]"]*\]',re.S)
def zoned(x):
    m=ZN.match(x)
    if not m: return 0
    t=ts(m[1]); return t-((-1 if m[2]==b'-' else 1)*(int(m[3])*60+int(m[4]))*60000 if m[2] else 0) if t else 0
def agarg(n,a):
    g=lambda *k: next((a[x] for x in k if a.get(x)),b'')
    if n==b'run_command':
        d=g(b'toolSummary',b'Description'); return cut(g(b'CommandLine'),150)+((b'\\u0001'+cut(d,90)) if d else b'')
    if re.search(rb'web|url|browser',n): return g(b'query',b'Query',b'Url',b'url')
    if re.search(rb'grep|find|search',n): return g(b'Query',b'Pattern',b'query',b'pattern')
    if n==b'call_mcp_tool': return g(b'ServerName')+b' '+g(b'ToolName')
    if n==b'invoke_subagent': return g1(ROLE,g(b'Subagents')) or b''
    if n==b'ask_question': return g1(QUES,g(b'questions')) or b''
    return g(b'Path',b'AbsolutePath',b'TargetFile',b'DirectoryPath',b'SearchPath',b'Prompt',b'Action')
BIG={b'CodeContent',b'Content',b'ReplacementContent',b'Replacement',b'TargetContent',b'Target'}
def agdone(f,e1):
    h=f.pop('hold',None)
    if not h: return
    t,n,l,ss=h; out=int(g1(R['ot'],l) or 0); e1=e1 or t+1000+out*7; e1=max(e1,t)
    if ss.startswith(b'CANCEL'): e(f,'P',e1,'','i'); return
    v=g1(AR['model'],l)
    if v and v!=f.get('model'): f['model']=v; e(f,'G',t,v)
    if out: e(f,'K',e1,out)
    u=int(g1(AR['it'],l) or 0)+int(g1(AR['ct'],l) or 0)
    if u: e(f,'U',e1,u,1048576 if b'gemini' in (f.get('model') or b'').lower() else 0)
    p=l.find(b'"tool_calls":['); i=0
    while p>=0:
        m=AT.search(l,p)
        if not m: break
        nm,p,a=m[1],m.end(),{}
        while True:
            q=AP.match(l,p)
            if not q: break
            v=q[2] if q[2] is not None else q[3]; a[q[1]]=v if q[1] in BIG else v[:700]; p=q.end()
        i+=1
        if nm==b'run_command': f.setdefault('cmd',set()).add(n+i)
        e(f,'T',e1,b'ag:'+nm,cut(agarg(nm,a),300),n+i); w=a.get(b'CodeContent',a.get(b'Content')); x=a.get(b'ReplacementContent',a.get(b'Replacement'))
        if nm in (b'edit_file',b'replace_file_content') and x is not None: e(f,'L',e1,'','%d,%d,'%lines(a.get(b'TargetContent',a.get(b'Target',b'')),x),n+i)
        elif nm.startswith(b'write') and w is not None: w=re.sub(rb'(?:\\+n)?(?:\\?")?$',b'',w,count=1); e(f,'L',e1,'','%d,0,%s'%(len(re.findall(rb'\\+n',w))+1,'n' if re.search(rb'false',a.get(b'Overwrite',b''),re.I) else ''),n+i)
    x=g1(AR['tx'],l) or b''
    if i and not x: return
    e(f,'A',e1,'' if i else 'end_turn',cut(x,240) if i else ht(g1(ALL['con'],l) or b''))
    if not i and (f.get('bg') or f.get('hb')): f['hb']=len(f['bg']); e(f,'D',e1,0,f['hb'])
def agy(f,l):
    h=l[:500]; v=g1(AR['st'],h)
    if v is None: return
    n=int(v); run=f.setdefault('run',set()); bg=f.setdefault('bg',set())
    if 'st' in f and n<=f['st']:
        if n not in run: return
        run.discard(n)
    src=g1(AR['src'],h) or b''; ty=g1(AR['ty'],h) or b''; ss=g1(AR['ss'],h) or b'DONE'; v=g1(AR['ca'],h); t=ts(v) if v else 0
    if not t or not ty: return
    pl=ty==b'PLANNER_RESPONSE'
    if pl and not re.match(rb'DONE|ERROR|CANCEL',ss): return
    us=ty in (b'USER_INPUT',b'REQUEST'); f['st']=max(f.get('st',n),n); agdone(f,0 if us else t)
    if not f.get('ent'): agmeta(f,t)
    if pl:
        for k in sorted(run):
            e(f,'R',t,'',k)
            if k in f.get('cmd',()): bg.add(k)
        run.clear(); f['hold']=(t,n,l,ss); return
    if us:
        l=ORC.sub(b'',l); x=re.sub(rb'(?:\\n|\s)*</USER_REQUEST>.*',b'',g1(AR['us'],l) or b'',flags=re.S); bg.clear()
        if f.get('ent')=='sub': f['ent']=''; agmeta(f,t)
        e(f,'P',t,cut(x,240),''); return
    if ty==b'SYSTEM_MESSAGE':
        if not n: f['ent']='sub'; e(f,'M',t,'','sub')
        for m in AR['task'].finditer(l): bg.discard(int(m[1]))
        return
    if ty==b'CHECKPOINT': e(f,'C',t); return
    if ty==b'ERROR_MESSAGE':
        x=g1(AR['er'],l) or b''
        if re.search(rb'attempt \d',x): e(f,'R',t,'e','')
        else: e(f,'X',t,cut(x,240))
        return
    if src!=b'MODEL': return
    if re.match(rb'RUNNING|PENDING|GENERATING',ss): run.add(n); return
    if b'WAIT' in ss: e(f,'T',t,'ag:ask_permission','',n); run.add(n); return
    v=g1(AR['ends'],l); w=zoned(v) if v else 0
    bad=re.match(rb'ERROR|CANCEL',ss) or (n in f.get('cmd',()) and re.search(rb'exit(?:ed with)? code:? ?-?[1-9]',l[:1500],re.I))
    if n in f.get('cmd',()) and not bad: gits(f,w or t,l,n)
    e(f,'R',w or t,'e' if bad else '',n)
# 文件夹不在日志里，在它旁边的数据库里：只把文件当字节读，不打开数据库。正在跑的会话先看-wal
def agmeta(f,t):
    m=re.match(r'(.*)/brain/([^/]+)/',f['p'],re.S)
    if not m: return
    c=b''
    for x in ('-wal',''):
        if c: break
        try:
            with open('%s/conversations/%s.db%s'%(m[1],m[2],x),'rb') as h: d=h.read(6000000)
        except OSError: continue
        for w in WS.finditer(d): q=w[1]; c=d[w.end():w.end()+((q[0]&127)|(q[1]<<7) if len(q)>1 else q[0])]
    c=re.sub(rb'%([0-9A-Fa-f]{2})',lambda k:bytes([int(k[1],16)]),re.sub(rb'^file://',b'',c)); c=re.sub(rb'(?<=.)/+$',b'',c)
    if c and not re.search(rb'[\x00-\x1f]',c): f['cwd']=1; c=re.sub(rb'(["\\])',rb'\\\1',c)
    elif f.get('ent'): return
    else: c=b''
    f['ent']=f.get('ent') or os.path.basename(m[1]) or 'antigravity'; e(f,'M',t,c,f['ent'])
TM={}
def agname():
    for r in A:
        q=r+'/cache/conversation_metadata.json'
        try: s=os.stat(q)
        except OSError: continue
        if TM.get(q)==int(s.st_mtime) and not TM.get('new'): continue
        TM[q]=int(s.st_mtime)
        if s.st_size>2e7: continue
        try:
            with open(q,'rb') as h: d=h.read()
        except OSError: continue
        for f in F.values():
            if f['k']!='g' or not f['p'].startswith(r+'/brain/'): continue
            i=f['p'][len(r)+7:].split('/')[0].encode(); m=re.search(rb'"'+re.escape(i)+rb'"\s*:\s*\{\s*"summary"\s*:\s*\{[^{}]{0,400}?"Title"\s*:\s*"('+S+rb'{1,200})"',d)
            if not m or m[1]==f.get('nm'): continue
            f['nm']=m[1]; e(f,'N',0,cut(m[1],160),'ai')
    TM['new']=0
def feed(f):
    try: z=os.path.getsize(f['p'])
    except OSError: return
    if z<f['o']: f['o']=0
    if z==f['o']: return
    go={'c':claude,'x':codex,'g':agy}[f['k']]
    try:
        with open(f['p'],'rb') as h:
            h.seek(f['o'])
            for l in h:
                if not l.endswith(b'\n'): break
                f['o']+=len(l); go(f,l)
    except OSError: return
    if f.get('hold'):
        try: m=int(os.path.getmtime(f['p']))*1000
        except OSError: m=0
        agdone(f,m)
    if f['k']=='g' and not f.get('cwd'):
        f['try']=f.get('try',0)+1
        if f['try']<40: agmeta(f,0)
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
    for q in A:
        try:
            for y in os.listdir(q+'/brain'):
                if re.match(r'[0-9a-fA-F]{8}-',y): add('g',q+'/brain/'+y+'/.system_generated/logs/transcript.jsonl')
        except OSError: pass
    return sorted(r,key=lambda a:-a[3])
def take(a):
    global n
    k,p,z,m=a; f=dict(k=k,p=p,o=0,i=n,seen=m); n+=1; F[p]=f; TM['new']=TM.get('new') or k=='g'; O.write(b'\t'.join([b'F',b(f['i']),b(k),re.sub(rb'[\t\n]',b' ',os.fsencode(p)),b(z),b(int(m))])+b'\n'); feed(f)
    try: mt=int(os.stat(p).st_mtime)
    except OSError: mt=0
    O.write(b'\t'.join([b'Z',b(f['i']),b(f['o']),b(mt)])+b'\n')
a=find(True); tot=len(a); O.write(b'S\tstart\t%d\n'%tot); i=0
for x in a:
    take(x); i+=1
    if i%5==0 or i==tot: O.write(b'S\tprog\t%d\t%d\n'%(i,tot)); O.flush()
agname(); O.write(b'S\tready\t%d\n'%tot); O.flush()
if once: sys.exit(0)
# 信箱：来了一问就捏住它的管子，报上去；有了回执就递进去；那头走了也报一声
ASK={}
def quit(*_):
    try:
        if box and int(open(box+'/on').read() or 0)==os.getpid(): os.unlink(box+'/on')
    except (OSError,ValueError): pass
    os._exit(0)
def rm(p):
    try: os.unlink(p)
    except OSError: pass
def here(p):
    try: os.kill(int(p),0); return True
    except OSError: return False
def ls():
    try: return sorted(os.listdir(box))
    except OSError: return []
def sign():
    try:
        with open(box+'/on.%d'%os.getpid(),'w') as h: h.write('%d\n'%os.getpid())
        os.rename(box+'/on.%d'%os.getpid(),box+'/on')
    except OSError: pass
def mine():
    try:
        with open(box+'/on') as h: p=h.read().strip()
    except OSError: p=''
    if p==str(os.getpid()): return True
    if p.isdigit() and here(p): return False
    sign(); return True
if box:
    for g in (signal.SIGTERM,signal.SIGINT,signal.SIGHUP): signal.signal(g,quit)
    try: os.mkdir(box,0o700)
    except OSError: pass
    try: os.chmod(box,0o700)
    except OSError: pass
    for x in ls():
        m=re.match(r'(\d+)-\d+\.',x)
        if m and not here(m[1]): rm(box+'/'+x)
    sign()
def post():
    for x in ls() if mine() else ():
        m=re.match(r'(\d+-\d+)\.ask$',x)
        if not m or m[1] in ASK: continue
        i=m[1]; got=box+'/'+i+'.got'
        try: w=os.open(box+'/'+i+'.say',os.O_WRONLY|os.O_NONBLOCK)
        except OSError: continue
        try:
            fcntl.fcntl(w,fcntl.F_SETFL,fcntl.fcntl(w,fcntl.F_GETFL)&~os.O_NONBLOCK); os.rename(box+'/'+x,got)
            with open(got,'rb') as h: t=h.read(60001); at=int(os.fstat(h.fileno()).st_mtime*1000)
        except OSError: os.close(w); continue
        tp=re.search(rb'"transcript_path":"([^"]*)"',t); ASK[i]=dict(w=w,t=time.time(),b=b'"tool_name":"Bash"' in t,f=tp[1].decode('utf-8','replace') if tp else ''); rm(got); w1=0 if len(t)>60000 else 1; O.write(b'K\t%s\t%d\t%d\t%s\n'%(b(i),w1,at,cut(t,60000).rstrip(b' ')))
    for i in sorted(ASK):
        try:
            with open(box+'/'+i+'.do','rb') as h: t=h.read()
        except OSError: t=None
        if t is not None:
            if not t.endswith(b'\n'): continue
            rm(box+'/'+i+'.do'); w=ASK.pop(i)['w']; ok=1 if t.strip() else 0
            if ok:
                try:
                    n=0
                    while n<len(t): n+=os.write(w,t[n:])
                except OSError: ok=0
            os.close(w); O.write(b'k\t%s\t%d\n'%(b(i),ok))
        elif not here(i.split('-')[0]):
            os.close(ASK.pop(i)['w']); rm(box+'/'+i+'.say'); O.write(b'k\t%s\t0\n'%b(i))
# 老版本的Claude Code不记“开始跑了”那一行：你在终端里点了Yes，只能看它名下是不是新起了一条命令。等久了就看得稀一点
def kids(k):
    L=[i for i in sorted(ASK) if ASK[i]['b'] and not F.get(ASK[i]['f'],{}).get('cs') and ('s' not in ASK[i] or k and k%(10 if time.time()-ASK[i]['t']>600 else 2)==0)]
    if not L: return
    try: out=subprocess.run(['/bin/ps','-axo','pid=,ppid=,args='],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL).stdout
    except OSError: return
    P={}
    for l in out.split(b'\n'):
        m=re.match(rb'\s*(\d+)\s+(\d+)\s+(.*)',l)
        if m: P[int(m[1])]=(int(m[2]),m[3])
    for i in L:
        c=P.get(int(i.split('-')[0]),(0,))[0]
        if not c: continue
        old=ASK[i].get('s'); n=set()
        for q in sorted(P,key=str):
            if P[q][0]!=c or b'shell-snapshots' not in P[q][1]: continue
            n.add(q)
            if old is not None and q not in old: O.write(b'p\t%s\t%s\n'%(b(i),cut(P[q][1],3000)))
        ASK[i]['s']=n
k=0; hot=0; pp=os.getppid()
while True:
    if box and ASK:
        for _ in range(4): time.sleep(0.25); post(); O.flush()
        kids(k)
    else:
        time.sleep(1.0)
        if box: post(); kids(0)
    if os.getppid()!=pp: quit()
    k+=1; now=time.time()
    for f in list(F.values()):
        if now-f['seen']>3*86400 or (now-f['seen']>3600 and k%6): continue
        if feed(f): hot=4
    if k%3==0:
        for x in find(False): take(x); hot=4
        agname()
    if k%10==0 or hot>0: O.write(b'S\tbeat\n')
    hot=max(0,hot-1)
    O.flush()
`;

// 它最后说的那一段，原样取出来。平时只记头尾，在立轴上要看全文了，才来日志末尾找一回：给出那几行原文，页面自己解开
export const LAST_PERL = String.raw`
use strict; my ($k, $p) = @ARGV; open(my $h, "<", $p) or exit 1; binmode $h; my $z = -s $h; my (@o, $id);
for my $n (6e5, 1.2e7) { my $at = $z > $n ? int($z - $n) : 0; seek $h, $at, 0; my $b; read $h, $b, $z - $at; my @l = split /\n/, $b; shift @l if $at;
  for (reverse @l) { next unless substr($_, -1) eq "}"; # 末尾那行可能才写了一半
    if ($k eq "c") { next unless index($_, '"type":"assistant"') >= 0 && (index($_, '"type":"text"') >= 0 || index($_, '"name":"ExitPlanMode"') >= 0) && index($_, '"isSidechain":true') < 0; my $i = /"id":"(msg_[^"]+)"/ ? $1 : ""; last if @o && $i ne $id; $id = $i; unshift @o, $_; last if $i eq ""; }
    elsif ($k eq "x") { next unless /^\{"timestamp":"[^"]+"(?:,"ordinal":\d+)?,"type":"event_msg","payload":\{"type":"(?:task|turn)_complete"/; @o = ($_); last; }
    else { next unless /"type":"PLANNER_RESPONSE"/ && /"content":"/; @o = ($_); last; } }
  last if @o || !$at; }
print "$_\n" for @o;
`;
export const LAST_PYTHON = String.raw`
import os,re,sys
k,p=sys.argv[1:3]; h=open(p,'rb'); z=os.fstat(h.fileno()).st_size; o=[]; i0=None
for n in (600000,12000000):
    at=max(0,z-n); h.seek(at); l=h.read().split(b'\n'); l=l[1:] if at else l
    for x in reversed(l):
        if not x.endswith(b'}'): continue
        if k=='c':
            if b'"type":"assistant"' not in x or (b'"type":"text"' not in x and b'"name":"ExitPlanMode"' not in x) or b'"isSidechain":true' in x: continue
            m=re.search(rb'"id":"(msg_[^"]+)"',x); i=m[1] if m else b''
            if o and i!=i0: break
            i0=i; o.insert(0,x)
            if not i: break
        elif k=='x':
            if re.match(rb'\{"timestamp":"[^"]+"(?:,"ordinal":\d+)?,"type":"event_msg","payload":\{"type":"(?:task|turn)_complete"',x): o=[x]; break
        elif b'"type":"PLANNER_RESPONSE"' in x and b'"content":"' in x: o=[x]; break
    if o or not at: break
sys.stdout.buffer.write(b''.join(x+b'\n' for x in o))
`;
// 把那几行解成一段话。写好了等你看的计划，也在里头
export const last = (out) =>
  String(out || '')
    .split('\n')
    .filter(Boolean)
    .flatMap((l) => {
      try {
        const o = JSON.parse(l);
        return [
          o.payload?.last_agent_message ??
            (o.message ? o.message.content.map((b) => (b.type === 'text' ? b.text : b.input?.plan)).filter(Boolean).join('\n\n') : o.content), // prettier-ignore
        ];
      } catch {
        return [];
      }
    })
    .filter((t) => typeof t === 'string' && t.trim())
    .join('\n\n')
    .trim();
