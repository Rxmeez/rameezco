export interface BlogPost {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  tags: string[];
  content: string;
}

export const posts: BlogPost[] = [
  {
    slug: "caps-lock-private-key-macos",
    title: "Turning Caps Lock Into a Key No Other App Can See",
    date: "2026-12-24",
    excerpt: "Remapping Caps Lock takes one command. Making it a private modifier that survives crashes, password fields and reconnecting keyboards took a lot more. What I learned building Superkeys.",
    tags: ["swift", "macos", "software-development", "developer-tools"],
    content: `<p>Superkeys is a small macOS app that turns Caps Lock into a modifier. Hold it, press a letter, and an app opens. Hold it, press an arrow, and the window snaps to half the screen. Right Command does the same job for desktops. In the app, ✦ stands for Caps Lock:</p>
<img src="/images/superkeys-shortcuts.webp" alt="The Superkeys settings window, listing keys that open apps and keys that send other key combinations, such as Caps Lock and C sending Control C" width="560" height="576" loading="lazy" />
<p>The usual way to build a "Hyper" key is to have Caps Lock send ⌃⌥⇧⌘ all at once. It works, but every other app sees those modifiers too. I wanted a key that belongs to one program and is invisible to the rest. That sounds like a small difference. Most of the interesting problems came from it.</p>
<div class="mascot-aside">
<img src="/mascot.svg" alt="" width="67" height="67" class="mascot-img mascot-animated-default" />
<span class="mascot-aside-text">Node: I'm floating by. Caps Lock takes up a prime spot on the keyboard and its main job is to ruin passwords. It was due a new career.</span>
</div>
<h2>Caps Lock Is Not a Normal Key</h2>
<p>To see key presses on macOS you create an event tap, a callback that gets each keyboard event before apps do. Most keys send <code>keyDown</code> and <code>keyUp</code>. Caps Lock only sends <code>flagsChanged</code>. Once you clear the lock so the light stays off, that event can't tell you whether the key went down or came up.</p>
<p>So the first step happens lower down. macOS can remap keys at the HID layer, before events are created, and you can try it from a terminal:</p>
<pre><code class="language-bash"># Caps Lock becomes F18 (replaces any mappings you already have)
hidutil property --set '{"UserKeyMapping":[{
  "HIDKeyboardModifierMappingSrc": 0x700000039,
  "HIDKeyboardModifierMappingDst": 0x70000006D
}]}'

# Back to normal
hidutil property --set '{"UserKeyMapping":[]}'</code></pre>
<p>F18 is a plain key with a clean press and release, no app treats it as a modifier, and a laptop keyboard doesn't have one. Superkeys sets the same property from inside the app, merges its entries with any the user already had, and puts theirs back when it quits.</p>
<h2>Swallowing Keys Properly</h2>
<p>With F18 arriving as an ordinary key, the tap can hide it. Returning <code>nil</code> from the callback means the event never reaches another app. This is the idea, much simplified:</p>
<pre><code class="language-swift">func handle(type: CGEventType, event: CGEvent) -&gt; Unmanaged&lt;CGEvent&gt;? {
  let key = event.getIntegerValueField(.keyboardEventKeycode)

  if key == f18 {
    hyperHeld = (type == .keyDown)
    return nil
  }
  if type == .keyDown, hyperHeld {
    consumed.insert(key)
    runShortcut(for: key)
    return nil
  }
  if type == .keyUp, consumed.remove(key) != nil {
    return nil
  }
  return Unmanaged.passUnretained(event)
}</code></pre>
<p>The <code>consumed</code> set matters. If you swallow a key press, you have to swallow its release as well, even if Caps Lock was let go first. Otherwise an app gets a key up for a key it never saw go down. Every key is swallowed while Caps Lock is held, including ones with no shortcut, so a mistyped chord never leaves a stray letter in your document.</p>
<h2>What If the App Crashes?</h2>
<p>The remap lives in the system, not in the app. If Superkeys is killed, Caps Lock carries on sending F18 to nobody, and the key looks dead.</p>
<p>A process can't clean up after its own <code>kill -9</code>, so a tiny shell process does it instead:</p>
<pre><code class="language-bash">read -r _
/usr/bin/hidutil property --set '{"UserKeyMapping":[...]}'</code></pre>
<p>Its standard input is a pipe, and Superkeys holds the other end. <code>read</code> blocks until that end closes, and macOS closes it when the app exits for any reason. Then the original mappings go back. An earlier version checked every two seconds whether the app was alive. The pipe reacts faster and does nothing at all while it waits.</p>
<h2>Keyboards Come and Go</h2>
<p>The symptom here was odd: the right Command shortcuts could stop working while Caps Lock carried on as normal.</p>
<p>The cause was keyboards reconnecting. A keyboard that appears after the remap was set, such as a Bluetooth one waking up, starts without it. Caps Lock still worked because the app has a fallback for the raw key. Right Command had no fallback, so it was simply Command again.</p>
<p>The fix is to ask IOKit for a notification when a keyboard service appears, then write the mapping again half a second after the last one. One keyboard shows up as several services, so they arrive in a burst.</p>
<h2>Password Fields Hide Everything</h2>
<p>When a password field has focus, macOS turns on Secure Input and event taps stop seeing key presses. Terminals can do the same with Secure Keyboard Entry. That is a good security feature, and it broke my shortcuts: Caps Lock + V typed a plain "v".</p>
<p>My first fix was to register the shortcuts as system hot keys as well, because hot keys still arrive. It did nothing. Under Secure Input, hot keys on ordinary keys never arrive. Only ones that include ⌘, ⌃ or ⌥ get through.</p>
<p>So while Secure Input is on, Caps Lock is remapped again, this time to right Control. Now Caps Lock + V really is ⌃V, which types nothing and which macOS will deliver. Superkeys registers its shortcuts as Control hot keys for that time and passes them to the same handler as usual. It isn't perfect: two-key sequences and the Shift + arrow shortcuts still don't work there.</p>
<p>There is also no notification for Secure Input. Rather than poll, the app checks when focus could have moved: after a click, a key press or an app switch.</p>
<h2>Moving Between Desktops Without an API</h2>
<p>macOS has no public API for Spaces. There are private functions, and one of them, <code>CGSManagedDisplaySetCurrentSpace</code>, sounds like exactly the right one. Call it and the system's records say you are on the new desktop, while the screen still shows the old one.</p>
<p>What works is asking the system to do it. macOS ships "Switch to Desktop 1" to "Switch to Desktop 9" shortcuts, turned off by default. Superkeys turns them on and presses them for you. For switching, private calls are only used to read which desktops exist.</p>
<p>Moving a window to another desktop is stranger. Current macOS ignores the private "move window" call when it comes from another process. But if you drag a window by its title bar and switch desktop, the window comes with you. So that is what the app does: press the mouse on an empty part of the title bar, nudge the window, send the desktop shortcut, wait for the window to arrive, let go, and put the window and pointer back. It takes about half a second.</p>
<img src="/images/superkeys-desktops-panel.webp" alt="The Superkeys panel for right Command, showing the desktops on each of two displays and the keys to switch desktop, move a window and flip back" width="436" height="326" loading="lazy" />
<h2>Terminals Never Looked Snapped</h2>
<p>Pressing Caps Lock + → snaps a window to the right half. Pressing it again moves the window to the next display. To know which one you want, the app has to ask whether the window is already snapped.</p>
<p>I compared the window's frame with the target and allowed 12 points of slack. Terminals failed every time. They size themselves in whole rows of text, so a snapped Ghostty window came out 16 points taller than its half. Each press snapped it again and it never moved on.</p>
<pre><code class="language-swift">// Top left corner in place; size may be about a character cell out.
// In Cocoa coordinates y points up, so maxY is the top edge.
static func close(_ a: CGRect, _ b: CGRect) -&gt; Bool {
  abs(a.minX - b.minX) &lt; 12 &amp;&amp; abs(a.maxY - b.maxY) &lt; 12
    &amp;&amp; abs(a.width - b.width) &lt; 48 &amp;&amp; abs(a.height - b.height) &lt; 48
}</code></pre>
<p>Raising the slack everywhere would have been the lazy fix. The better question was what a terminal keeps fixed, and the answer is its top left corner. So the corner is checked strictly and the size loosely.</p>
<h2>Key Takeaways</h2>
<ul>
  <li>If you change system state, plan for your process dying without warning. A pipe closing is a reliable signal and costs nothing</li>
  <li>A fallback can hide a fault. Caps Lock kept working, so a lost mapping only showed up on the other key</li>
  <li>A private function that returns without an error hasn't necessarily done anything. Check the result on screen</li>
  <li>When a comparison is too strict, find out what the other side keeps fixed before you raise the tolerance</li>
</ul>
<p>Superkeys is free and open source under the GPL. You can get it at <a href="https://superkeys.space" target="_blank" rel="noopener noreferrer">superkeys.space</a> or read the <a href="https://github.com/Rxmeez/superkeys-space" target="_blank" rel="noopener noreferrer">source on GitHub</a>.</p>
<div class="mascot-aside">
<img src="/mascot-thinking.svg" alt="" width="67" height="67" class="mascot-img mascot-animated-thinking" />
<span class="mascot-aside-text">Node: I'm processing the part where an app picks up a window with an invisible hand and carries it to another desktop. I have questions.</span>
</div>
<p>See also: [[superkeys]] in my projects, and [[dbt-maximum-lag-not-cron]], which is a very different project with the same lesson about checking what a platform really does.</p>`,
  },
  {
    slug: "dbt-maximum-lag-not-cron",
    title: "Scheduling dbt by Maximum Lag Instead of Cron",
    date: "2026-12-24",
    excerpt: "Cron answers when a job should start. What people ask is how old the data is allowed to be. Notes from building Freshet, an orchestrator for dbt on BigQuery that schedules by lag.",
    tags: ["dbt", "bigquery", "data-engineering", "typescript"],
    content: `<p>Most dbt projects run on a cron schedule. Every hour, or every morning at six, build everything. It is simple, and for a lot of teams it is enough.</p>
<p>Freshet is my attempt at a different question. Instead of "when should this run?", each model says how far behind its source data it may be, and the orchestrator works out what to build and when. It is open source, written in TypeScript, and works with dbt on BigQuery.</p>
<p>To be clear about its state: I have tested it end to end against a real BigQuery sandbox project, not in production. It isn't the only idea in this space either. dbt has a hosted service, dbt State, that skips models it thinks are unchanged.</p>
<div class="mascot-aside">
<img src="/mascot-thinking.svg" alt="" width="67" height="67" class="mascot-img mascot-animated-thinking" />
<span class="mascot-aside-text">Node: I'm processing <code>0 * * * *</code>. It says when to start. It says nothing about whether there is anything to do.</span>
</div>
<h2>What Cron Can't Know</h2>
<p>A cron schedule is a guess about when data arrives. Guess too early and the build misses a load that lands five minutes later, so the table is an hour behind. Guess too often and you pay to rebuild tables whose sources haven't changed. Neither shows up as a failure. The run is green both times.</p>
<p>What people actually ask for is "this dashboard should never be more than 30 minutes behind". So that is the setting:</p>
<pre><code class="language-sql">{{ config(
    materialized='incremental',
    meta={'freshet': {'max_lag': '30m'}}
) }}</code></pre>
<h2>Working Backwards From a Deadline</h2>
<p>When a source changes, every model below it gets a deadline: the time of that change plus the model's maximum lag. The clock starts at the source, however far downstream the model is.</p>
<p>From there you work backwards. Say orders land at 09:00 and a report may be 30 minutes behind, so it is due at 09:30. If the report takes 2 minutes to build and its parent takes 3, the parent must start by 09:25. That is its latest start. An expensive model waits until then, so several loads go into one build. A cheap one starts at once, unless it was already built within the last lag window.</p>
<p>If a build changes 0 rows, it stops there and nothing below it is built.</p>
<p>One rule I had to throw away was "a model is ready when all its parents are fresh". It sounds obviously right. But a parent fed by a stream is out of date again a second after each build, so its children would never run. The better test is whether the parent still owes changes as old as the ones the child is waiting to build.</p>
<p>The plan is a page in the dashboard, with a reason beside every model. This is Freshet's demo, which runs over a made-up shop:</p>
<img src="/images/freshet-plan.webp" alt="Freshet's plan page. A model called refunds has failed a test and holds up finance_daily, and a table lists what will build next, when, and why each model is waiting" width="1440" height="900" loading="lazy" />
<h2>The Scheduler Is a Pure Function</h2>
<p>Rules like these interact, and they are painful to test with real builds and real waiting. So the scheduler does no I/O. It takes a snapshot and returns a plan:</p>
<pre><code class="language-ts">export interface Clock {
  now(): Date;
}

export function plan(
  graph: Graph, settings: Settings, clock: Clock, capacity: Capacity,
): Plan</code></pre>
<p>It remembers nothing between calls. The same graph and the same time always give the same plan, so a test for "what happens 29 minutes later" just passes a different clock.</p>
<p>I also made the rule hard to break. That package is type checked with no ambient types, so <code>process</code>, <code>fetch</code> and <code>console</code> don't compile there. "No I/O" is a build error and not a convention.</p>
<p>The biggest payoff was fuzz testing. A simulator runs the planner against random projects with random failures, dead workers, pauses and deploys, then checks that every table ends up complete. It found a deadlock I hadn't thought of. Two full refreshes overlapped, the second was upstream of the first, and each waited for the other for ever. The fix was to treat all outstanding refreshes as one set and let the graph decide the order.</p>
<h2>Who Wrote to This Table?</h2>
<p>Freshet hears about new data from BigQuery's audit log. But its own builds write to tables too, so it has to tell its writes from everyone else's.</p>
<p>dbt can turn its query comment into BigQuery job labels, so every build carries its run id:</p>
<pre><code class="language-yaml">query-comment:
  comment: "{{ freshet.query_comment() }}"
  job-label: true</code></pre>
<p>A write to a source without that label is new data. A write to a model without it means something other than Freshet changed the table, which raises an alert.</p>
<p>There were two catches. The audit event has the job's name but not its labels, so each event needs a lookup, which takes about 90 ms. And dbt loads seeds with a job that has no labels at all, so without a special case Freshet would report its own seeds as somebody else's work.</p>
<h2>What the Audit Log Doesn't Tell You</h2>
<p>Before writing any scheduling code I tested what each kind of write looks like from the outside:</p>
<table>
<thead><tr><th>Write</th><th>Audit event arrives</th></tr></thead>
<tbody>
<tr><td>Load job, <code>INSERT</code>, <code>MERGE</code></td><td>Within seconds</td></tr>
<tr><td>Storage Write API, default stream</td><td>After 4 to 5 minutes</td></tr>
<tr><td>Legacy streaming (<code>insertAll</code>)</td><td>Never</td></tr>
</tbody>
</table>
<p>So an orchestrator that only listens to events would miss legacy streaming completely, and hear about the newer kind late. The table's last modified time is a tempting fallback, but it only moved when the streaming buffer flushed, 3.5 minutes after the last row in my test.</p>
<p>The answer was in the same free <code>tables.get</code> call. It returns <code>streamingBuffer.estimatedRows</code>, which grew with every insert. Freshet polls that, the row count and the modified time, every 30 seconds in the sandbox.</p>
<h2>BigQuery Only Prunes for Constants</h2>
<p>This is the finding I would pass on to anyone writing incremental models, with or without Freshet. The common pattern looks like this:</p>
<pre><code class="language-sql">{% if is_incremental() %}
where loaded_at &gt; (select max(loaded_at) from {{ this }})
{% endif %}</code></pre>
<p>It looks fine, but it scans the whole source, because BigQuery can't use a subquery to skip partitions. On a partitioned source table of 280,000 rows:</p>
<table>
<thead><tr><th>Filter</th><th>Read</th></tr></thead>
<tbody>
<tr><td>None</td><td>35.3 MB</td></tr>
<tr><td><code>loaded_at &gt; (select max(...))</code></td><td>37.5 MB</td></tr>
<tr><td><code>loaded_at &gt; timestamp '...'</code></td><td>0.6 MB</td></tr>
</tbody>
</table>
<p>The fix is to run the <code>max()</code> query first and write the answer into the SQL as a constant. A dbt macro can do that. The same applies to the target of a <code>MERGE</code>: merging 14 rows into a 49.6 MB table read all of it, until the source was filtered to constant dates and the join included the date. Then it read 1.0 MB.</p>
<p>A strict "newer than the newest row" filter has a second problem. A row can be stamped earlier but become visible later, and then it is skipped for good. I reproduced that on BigQuery, so the macro now rereads a 10 minute overlap and leaves out rows that haven't changed.</p>
<h2>Fresher Isn't Free</h2>
<p>With a 3 minute lag, my sandbox was billed for 1.61 GB in 17 minutes while reading only 17 MB. BigQuery bills at least 10 MB for each table a query names, so lots of small builds add up. The default in the sandbox is now 15 minutes. A maximum lag is a cost setting as much as a freshness one, so ask for the lag you need and not the lowest one that works.</p>
<h2>Where It Is Now</h2>
<p>The end-to-end suite runs against real BigQuery: late data, a worker killed in the middle of a build, a broken model, a code change during a build. The current report has 19 scenarios passing. One more hasn't been run, because it needs a paid BigQuery reservation.</p>
<h2>Key Takeaways</h2>
<ul>
  <li>Schedule by how old data may be, and let start times follow from that</li>
  <li>Keep scheduling rules free of I/O and pass in the clock. Then you can fuzz them</li>
  <li>Measure what your platform reports before you design around it. Legacy streaming never showed up in the audit log at all</li>
  <li>Check bytes read on your incremental models. If the filter is a subquery, you are probably scanning everything</li>
</ul>
<p>The code, the decisions and the full measurements are <a href="https://github.com/Rxmeez/freshet" target="_blank" rel="noopener noreferrer">on GitHub</a>.</p>
<div class="mascot-aside">
<img src="/mascot-surprised.svg" alt="" width="67" height="67" class="mascot-img mascot-animated-surprised" />
<span class="mascot-aside-text">Node: I'm surprised by the 10 MB minimum. Reading 17 MB and paying for 1.61 GB is a very expensive way to feel up to date.</span>
</div>
<p>See also: [[freshet]] in my projects, [[dbt-unit-tests-macros]] for testing macros like the one above, and [[first-value-last-value-bigquery]] for another BigQuery default that surprises people.</p>`,
  },
];
