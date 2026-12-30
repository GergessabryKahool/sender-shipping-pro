using System;
using System.Collections;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;

[assembly: AssemblyTitle("Sender Shipping Pro v6.0 - منظومة سيندر شيبنج الاحترافية")]
[assembly: AssemblyDescription("Sender Shipping Pro v6.0 — منظومة إدارة ومراجعة ومقارنة وإرسال شيتات الشحن والربط المباشر مع تربو")]
[assembly: AssemblyCompany("By Gerges Sabry")]
[assembly: AssemblyProduct("Sender Shipping Pro v6.0")]
[assembly: AssemblyCopyright("Copyright © 2026 By Gerges Sabry. All Rights Reserved.")]
[assembly: AssemblyVersion("6.0.0.0")]
[assembly: AssemblyFileVersion("6.0.0.0")]

namespace SmartShippingDesktop
{
    static class Program
    {
        private static string AppDir;
        private static TcpListener Listener;
        private static volatile bool IsRunning = true;
        private static int Port = 48921;
        private static readonly UTF8Encoding Utf8NoBom = new UTF8Encoding(false);
        private static DateTime LastActivityUtc = DateTime.UtcNow;
        private static volatile bool AnyClientConnected = false;
        private static readonly object LogLock = new object();
        private static readonly ConcurrentQueue<string> LogQueue = new ConcurrentQueue<string>();
        private static readonly AutoResetEvent LogSignal = new AutoResetEvent(false);
        private static bool LogWorkerStarted = false;
        private static readonly object DbLock = new object();
        private static DateTime LastDbBackupUtc = DateTime.MinValue;
        private static readonly object BatchLock = new object();
        private const string AppDisplayName = "Sender Shipping Pro";
        private const string AppVersionStr = "6.0.0";
        private const string AppCopyrightStr = "Copyright © 2026 By Gerges Sabry";
        private static readonly object ConfigLock = new object();
        private static readonly object AuthLock = new object();
        private static readonly object LicenseLock = new object();
        private static readonly Dictionary<string, BatchState> ActiveBatches = new Dictionary<string, BatchState>();
        private static readonly Dictionary<string, AuthSessionInfo> ActiveSessions = new Dictionary<string, AuthSessionInfo>();
        private static readonly string ServerBootId = GenerateRandomHex(16);
        private static int ConsecutiveFailedLogins = 0;
        private static DateTime LoginLockoutUntilUtc = DateTime.MinValue;
        private static int ConsecutiveFailedSerials = 0;
        private static DateTime SerialLockoutUntilUtc = DateTime.MinValue;
        private static string SessionActivatedSerialId = "";
        private static string SessionActivatedSerialFp = "";
        private static string SessionActivatedSerialHint = "";
        private static string CachedMachineFingerprint = null;
        private static bool IsHeadlessTestMode = false;
        private static string CachedCfgTurboEmail = "";
        private static string CachedCfgTurboPass = "";
        private static string CachedCfgBaseUrl = "https://platform.turbo.info";
        private static readonly Regex LoopbackOriginRegex = new Regex(@"^https?://(127\.0\.0\.1|localhost)(:\d+)?$", RegexOptions.IgnoreCase | RegexOptions.Compiled);
        private static readonly byte[] DpapiEntropy = Encoding.UTF8.GetBytes("SmartShippingPro_DPAPI_v5_Entropy_2026!");
        private static readonly byte[] DpapiLicenseEntropy = Encoding.UTF8.GetBytes("SenderShippingPro_License_DPAPI_v6_ByGergesSabry_2026!");
        private static readonly string[][] DefaultLicenseSerialSeeds = new string[][]
        {
            new string[] { "SSP-01", "SSP-••••-••••-••••-G6E6", "ترخيص #1", "T4BMRYoZb4pvugrBnipvDQ==", "efHd7u0mSAUTIOg+oNvTg9UGfwh7d0V5bUeqN4O3vxU=", "100000" },
            new string[] { "SSP-02", "SSP-••••-••••-••••-75UU", "ترخيص #2", "kTcPQ+Y740ej3IB7IbKYTA==", "5+N5nAhCUn0q3W91at38PxQe9Lp2XLponXWbh7tYtzU=", "100000" },
            new string[] { "SSP-03", "SSP-••••-••••-••••-X5G3", "ترخيص #3", "T71LH0+bB7RYNnsVFYOwhQ==", "CexMOIyvTbY8XLAeu+KAr76x/sGPCzDlirKNOG7CQn0=", "100000" },
            new string[] { "SSP-04", "SSP-••••-••••-••••-LZNR", "ترخيص #4", "GdtXMrWyJSCHHij6Z+9Jnw==", "JI5UGmEy8y8vQLdsrHqnSlThyTXcdK8/yDO6FM4qas0=", "100000" },
            new string[] { "SSP-05", "SSP-••••-••••-••••-2GLK", "ترخيص #5", "EA4RQanIzCgfvg5P0Ub6hg==", "+T8erEt4BtYgvhd55eju9XwSideJcFcCM86wqPMDtjs=", "100000" },
            new string[] { "SSP-06", "SSP-••••-••••-••••-37VY", "ترخيص #6", "lqAy3AmsITZ6bA4yoGZ+eg==", "KrUCARzNOez5cL3OlBSrnoIJNGeqVj02/znF6sUDfYQ=", "100000" },
            new string[] { "SSP-07", "SSP-••••-••••-••••-YKHJ", "ترخيص #7", "SZ4xp17mUqRNlW59ov757w==", "W4rL1zbzP2CsEkUvQrLcBMZERm63YTareXJ3UiwicBw=", "100000" },
            new string[] { "SSP-08", "SSP-••••-••••-••••-JN4R", "ترخيص #8", "5twJekTaYGCwQiXuXymwEA==", "CyrO+cLWdab0ohcSR+4ckA4ePyNxiv7/drVgcCwt7eA=", "100000" },
            new string[] { "SSP-09", "SSP-••••-••••-••••-DBZB", "ترخيص #9", "MpsilM0TyKiRfVXHw9ekGQ==", "YKVrEZlX/QuNRvb7ZuCuYi0qywfGnxxhGi5NJk7H5lY=", "100000" },
            new string[] { "SSP-10", "SSP-••••-••••-••••-BF96", "ترخيص #10", "HBu28lkaE76tc5097or18A==", "if32HidvFOcYJuSoGv2v7eanW0OHqVJcgE5/mPY9LZA=", "100000" }
        };
        private static string TurboWarmUrl = "https://platform.turbo.info/";
        private static string TurboAddOrderUrl = "https://platform.turbo.info/external-api/add-order";

        private sealed class AuthSessionInfo
        {
            public string Token;
            public string Role;
            public string Username;
            public DateTime CreatedAtUtc;
            public DateTime LastSeenUtc;
        }

        private sealed class BatchState
        {
            public volatile bool Cancelled = false;
        }

        private struct TurboCallResult
        {
            public int HttpStatus;
            public bool NetworkError;
            public bool TimedOut;
            public bool Transient;
            public string ResponseJson;
            public long ElapsedMs;
        }

        [DllImport("kernel32.dll", SetLastError = true)]
        private static extern bool SetHandleInformation(IntPtr hObject, uint dwMask, uint dwFlags);

        private static string GenerateRandomHex(int numBytes)
        {
            byte[] buf = new byte[numBytes];
            using (RNGCryptoServiceProvider rng = new RNGCryptoServiceProvider())
            {
                rng.GetBytes(buf);
            }
            StringBuilder sb = new StringBuilder(numBytes * 2);
            for (int i = 0; i < buf.Length; i++) sb.Append(buf[i].ToString("x2"));
            return sb.ToString();
        }

        private static void StartLogFlusher()
        {
            if (LogWorkerStarted) return;
            LogWorkerStarted = true;
            Thread t = new Thread(new ThreadStart(delegate
            {
                while (IsRunning || !LogQueue.IsEmpty)
                {
                    LogSignal.WaitOne(250);
                    FlushLogQueue();
                }
            }));
            t.IsBackground = true;
            t.Start();
        }

        private static void FlushLogQueue()
        {
            if (LogQueue.IsEmpty) return;
            try
            {
                StringBuilder batch = new StringBuilder();
                string item;
                int count = 0;
                while (count < 500 && LogQueue.TryDequeue(out item))
                {
                    batch.AppendLine(item);
                    count++;
                }
                if (batch.Length == 0) return;
                lock (LogLock)
                {
                    string path = Path.Combine(AppDir ?? AppDomain.CurrentDomain.BaseDirectory, "desktop_debug.log");
                    using (FileStream fs = new FileStream(path, FileMode.Append, FileAccess.Write, FileShare.ReadWrite))
                    using (StreamWriter sw = new StreamWriter(fs, Utf8NoBom))
                    {
                        sw.Write(batch.ToString());
                    }
                }
            }
            catch { }
        }

        private static void Log(string msg)
        {
            try
            {
                if (LogQueue.Count < 4000)
                {
                    LogQueue.Enqueue(DateTime.UtcNow.ToString("O") + " " + msg);
                    LogSignal.Set();
                }
            }
            catch { }
        }

        [STAThread]
        static void Main(string[] args)
        {
            AppDir = AppDomain.CurrentDomain.BaseDirectory;
            try
            {
                StartLogFlusher();
                Log("[MAIN] Starting Sender Shipping Pro Desktop v6.0 (Hardened Serial Licensing + Auth + Turbo Fast Engine) — By Gerges Sabry...");
                WebRequest.DefaultWebProxy = null;
                ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072 | (SecurityProtocolType)768 | SecurityProtocolType.Tls;
                ServicePointManager.Expect100Continue = false;
                ServicePointManager.UseNagleAlgorithm = false;
                ServicePointManager.DefaultConnectionLimit = 128;
                ServicePointManager.MaxServicePointIdleTime = 120000;
                ServicePointManager.DnsRefreshTimeout = 300000;
                ThreadPool.SetMinThreads(64, 64);

                bool headlessTest = false;
                bool noLaunch = false;
                int attachPid = 0;
                int headlessSleepMs = 45000;
                string testUpstream = null;
                if (args != null)
                {
                    foreach (string a in args)
                    {
                        if (a == "--headless-test") headlessTest = true;
                        if (a == "--no-launch") noLaunch = true;
                        if (a.StartsWith("--port=")) int.TryParse(a.Substring(7), out Port);
                        if (a.StartsWith("--attach-pid=")) int.TryParse(a.Substring(13), out attachPid);
                        if (a.StartsWith("--test-upstream=")) testUpstream = a.Substring(16);
                        if (a.StartsWith("--test-timeout=")) int.TryParse(a.Substring(15), out headlessSleepMs);
                    }
                }
                IsHeadlessTestMode = headlessTest;
                if (headlessTest && !string.IsNullOrEmpty(testUpstream))
                {
                    string baseUp = testUpstream.TrimEnd('/');
                    TurboWarmUrl = baseUp + "/";
                    TurboAddOrderUrl = baseUp + "/external-api/add-order";
                }

                EnsureAuthInitialized();
                RefreshTurboConfigCache();

                bool serverStartedByUs = false;
                int startPort = Port;
                for (int tryPort = startPort; tryPort <= startPort + 10; tryPort++)
                {
                    try
                    {
                        Listener = new TcpListener(IPAddress.Loopback, tryPort);
                        try { SetHandleInformation(Listener.Server.Handle, 1u, 0u); } catch { }
                        Listener.Start();
                        Port = tryPort;
                        serverStartedByUs = true;
                        Log("[LISTENER] Successfully listening on http://127.0.0.1:" + Port);
                        break;
                    }
                    catch (Exception ex)
                    {
                        Log("[LISTENER_TRY] Port " + tryPort + " in use: " + ex.Message);
                        try { if (Listener != null) Listener.Stop(); } catch { }
                    }
                }

                if (!serverStartedByUs)
                {
                    Log("[FATAL] Could not bind to any port between " + startPort + " and " + (startPort + 10));
                    MessageBox.Show("تعذر بدء السيرفر المحلي. يرجى إغلاق أي برامج مفتوحة وإعادة المحاولة.", "خطأ", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    return;
                }

                Thread serverThread = new Thread(ServerLoop);
                serverThread.IsBackground = true;
                serverThread.Start();
                ThreadPool.QueueUserWorkItem(delegate { WarmTurboConnections(12); });
                Thread.Sleep(30);

                if (headlessTest)
                {
                    Console.WriteLine("LISTENING_PORT=" + Port);
                    DateTime waitEnd = DateTime.UtcNow.AddMilliseconds(Math.Max(5000, headlessSleepMs));
                    while (IsRunning && DateTime.UtcNow < waitEnd)
                    {
                        Thread.Sleep(150);
                    }
                    IsRunning = false;
                    FlushLogQueue();
                    try { Listener.Stop(); } catch { }
                    return;
                }

                Process browserProc = null;
                DateTime launchUtc = DateTime.UtcNow;
                bool procStayedAlive = false;

                if (attachPid > 0)
                {
                    try { browserProc = Process.GetProcessById(attachPid); procStayedAlive = true; Log("[ATTACH] Attached to browser PID=" + attachPid); } catch { browserProc = null; }
                }

                if (!noLaunch && browserProc == null)
                {
                    string appUrl = "http://127.0.0.1:" + Port + "/";
                    Log("[LAUNCH] Launching browser window: " + appUrl);
                    browserProc = LaunchAppWindow(appUrl);
                    launchUtc = DateTime.UtcNow;
                }

                DateTime startUtc = DateTime.UtcNow;
                while (IsRunning)
                {
                    Thread.Sleep(2500);

                    if (browserProc != null)
                    {
                        bool alive = false;
                        try { alive = !browserProc.HasExited; } catch { alive = false; }
                        if (alive)
                        {
                            if ((DateTime.UtcNow - launchUtc).TotalSeconds > 6) procStayedAlive = true;
                            // Window process is actively open (even if minimized/throttled by Chromium) -> NEVER shut down!
                            LastActivityUtc = DateTime.UtcNow;
                            AnyClientConnected = true;
                            continue;
                        }
                        else if (procStayedAlive)
                        {
                            // Dedicated app browser process was open and has now closed -> exit cleanly after brief grace period
                            if ((DateTime.UtcNow - LastActivityUtc).TotalSeconds > 12)
                            {
                                Log("[SHUTDOWN] Dedicated browser process exited. Clean exit.");
                                break;
                            }
                            continue;
                        }
                    }

                    if (AnyClientConnected)
                    {
                        // Fallback when browser delegated to an existing process: allow 20 minutes for minimized/background sleep
                        if ((DateTime.UtcNow - LastActivityUtc).TotalSeconds > 1200)
                        {
                            Log("[SHUTDOWN] Browser window closed (heartbeat inactive for 1200s). Clean exit.");
                            break;
                        }
                    }
                    else
                    {
                        int graceSec = noLaunch ? 1200 : 180;
                        if ((DateTime.UtcNow - startUtc).TotalSeconds > graceSec)
                        {
                            Log("[SHUTDOWN] No client connected within grace period. Exiting.");
                            break;
                        }
                    }
                }

                IsRunning = false;
                try { Listener.Stop(); } catch { }
            }
            catch (Exception ex)
            {
                Log("[CRASH] " + ex.ToString());
            }
        }

        private static long WarmTurboConnections(int count)
        {
            Stopwatch sw = Stopwatch.StartNew();
            if (count < 1) count = 1;
            if (count > 24) count = 24;
            try
            {
                ServicePoint sp = ServicePointManager.FindServicePoint(new Uri(TurboAddOrderUrl));
                sp.ConnectionLimit = 128;
                sp.Expect100Continue = false;
                sp.UseNagleAlgorithm = false;
                sp.MaxIdleTime = 120000;
            }
            catch { }

            int remaining = count;
            using (ManualResetEvent doneEvt = new ManualResetEvent(false))
            {
                for (int i = 0; i < count; i++)
                {
                    ThreadPool.QueueUserWorkItem(delegate
                    {
                        try
                        {
                            HttpWebRequest req = (HttpWebRequest)WebRequest.Create(TurboWarmUrl);
                            req.Proxy = null;
                            req.Method = "HEAD";
                            req.KeepAlive = true;
                            req.ConnectionGroupName = "turbo_pool";
                            req.ServicePoint.Expect100Continue = false;
                            req.ServicePoint.UseNagleAlgorithm = false;
                            req.Timeout = 7000;
                            req.ReadWriteTimeout = 7000;
                            using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse()) { }
                        }
                        catch (WebException wex)
                        {
                            if (wex.Response != null)
                            {
                                try { using (wex.Response) { } } catch { }
                            }
                        }
                        catch { }
                        finally
                        {
                            if (Interlocked.Decrement(ref remaining) == 0) doneEvt.Set();
                        }
                    });
                }
                doneEvt.WaitOne(8000);
            }
            sw.Stop();
            return sw.ElapsedMilliseconds;
        }

        private static Process LaunchAppWindow(string url)
        {
            string profileDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "SmartShippingPro_DesktopApp_v2"
            );

            string[] candidates = new string[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Microsoft\Edge\Application\msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"Google\Chrome\Application\chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), @"Google\Chrome\Application\chrome.exe")
            };

            foreach (string exePath in candidates)
            {
                if (File.Exists(exePath))
                {
                    try
                    {
                        ProcessStartInfo psi = new ProcessStartInfo
                        {
                            FileName = exePath,
                            Arguments = string.Format("--app=\"{0}\" --window-size=1500,930 --user-data-dir=\"{1}\" --no-first-run --no-default-browser-check --disable-features=Translate,OptimizationHints,IntensiveWakeUpThrottling --disable-background-timer-throttling", url, profileDir),
                            UseShellExecute = false
                        };
                        return Process.Start(psi);
                    }
                    catch { }
                }
            }

            try
            {
                return Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
            }
            catch (Exception ex)
            {
                MessageBox.Show("تعذر فتح نافذة البرنامج:\n" + ex.Message, "خطأ", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return null;
            }
        }

        private static void ServerLoop()
        {
            while (IsRunning)
            {
                try
                {
                    TcpClient client = Listener.AcceptTcpClient();
                    ThreadPool.QueueUserWorkItem(HandleClient, client);
                }
                catch
                {
                    if (!IsRunning) break;
                }
            }
        }

        private static int FindHeaderEnd(byte[] buf, int len)
        {
            for (int i = 0; i <= len - 4; i++)
            {
                if (buf[i] == (byte)'\r' && buf[i + 1] == (byte)'\n' && buf[i + 2] == (byte)'\r' && buf[i + 3] == (byte)'\n')
                {
                    return i + 4;
                }
            }
            return -1;
        }

        [ThreadStatic]
        private static string CurrentRequestOrigin;
        [ThreadStatic]
        private static List<string> CurrentExtraResponseHeaders;

        private static string GetHeaderValue(Dictionary<string, string> headers, string name)
        {
            string val;
            return (headers != null && headers.TryGetValue(name, out val)) ? val : "";
        }

        private static string ExtractCookieValue(string cookieHeader, string cookieName)
        {
            if (string.IsNullOrEmpty(cookieHeader) || string.IsNullOrEmpty(cookieName)) return "";
            string[] parts = cookieHeader.Split(';');
            for (int i = 0; i < parts.Length; i++)
            {
                string part = parts[i].Trim();
                int eq = part.IndexOf('=');
                if (eq > 0)
                {
                    string k = part.Substring(0, eq).Trim();
                    if (string.Equals(k, cookieName, StringComparison.Ordinal))
                    {
                        return part.Substring(eq + 1).Trim();
                    }
                }
            }
            return "";
        }

        private static bool IsLoopbackOriginAllowed(Dictionary<string, string> headers, out string rejectedReason)
        {
            rejectedReason = "";
            string secSite = GetHeaderValue(headers, "Sec-Fetch-Site");
            if (string.Equals(secSite, "cross-site", StringComparison.OrdinalIgnoreCase))
            {
                rejectedReason = "Cross-site requests are blocked";
                return false;
            }
            string origin = GetHeaderValue(headers, "Origin");
            if (!string.IsNullOrEmpty(origin))
            {
                if (!LoopbackOriginRegex.IsMatch(origin))
                {
                    rejectedReason = "Origin not allowed";
                    return false;
                }
            }
            return true;
        }

        private static void AddResponseHeader(string headerLine)
        {
            if (CurrentExtraResponseHeaders == null) CurrentExtraResponseHeaders = new List<string>();
            CurrentExtraResponseHeaders.Add(headerLine);
        }

        private static void HandleClient(object obj)
        {
            TcpClient client = (TcpClient)obj;
            CurrentRequestOrigin = null;
            CurrentExtraResponseHeaders = null;
            try
            {
                client.NoDelay = true;
                client.ReceiveTimeout = 30000;
                client.SendTimeout = 30000;
                using (NetworkStream stream = client.GetStream())
                {
                    byte[] headerBuf = new byte[32768];
                    int totalReadBuf = 0;
                    int headerEnd = -1;
                    while (totalReadBuf < headerBuf.Length)
                    {
                        int r = stream.Read(headerBuf, totalReadBuf, headerBuf.Length - totalReadBuf);
                        if (r <= 0) break;
                        totalReadBuf += r;
                        headerEnd = FindHeaderEnd(headerBuf, totalReadBuf);
                        if (headerEnd >= 0) break;
                    }

                    if (totalReadBuf == 0 || headerEnd < 0) return;

                    string headerStr = Encoding.ASCII.GetString(headerBuf, 0, headerEnd);
                    string[] lines = headerStr.Split(new string[] { "\r\n" }, StringSplitOptions.None);
                    if (lines.Length == 0) return;

                    string[] reqParts = lines[0].Split(' ');
                    if (reqParts.Length < 2) return;

                    string method = reqParts[0].ToUpperInvariant();
                    string rawPath = reqParts[1];
                    int qIdx = rawPath.IndexOf('?');
                    string path = qIdx >= 0 ? rawPath.Substring(0, qIdx) : rawPath;
                    string queryStr = qIdx >= 0 ? rawPath.Substring(qIdx + 1) : "";

                    Dictionary<string, string> headers = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                    int contentLength = 0;
                    for (int li = 1; li < lines.Length; li++)
                    {
                        string line = lines[li];
                        int colonIdx = line.IndexOf(':');
                        if (colonIdx <= 0) continue;
                        string hName = line.Substring(0, colonIdx).Trim();
                        string hVal = line.Substring(colonIdx + 1).Trim();
                        if (hName.Equals("Cookie", StringComparison.OrdinalIgnoreCase) && headers.ContainsKey("Cookie"))
                        {
                            headers["Cookie"] = headers["Cookie"] + "; " + hVal;
                        }
                        else
                        {
                            headers[hName] = hVal;
                        }
                        if (hName.Equals("Content-Length", StringComparison.OrdinalIgnoreCase))
                        {
                            int.TryParse(hVal, out contentLength);
                        }
                    }

                    string reqOrigin = GetHeaderValue(headers, "Origin");
                    if (!string.IsNullOrEmpty(reqOrigin) && LoopbackOriginRegex.IsMatch(reqOrigin))
                    {
                        CurrentRequestOrigin = reqOrigin;
                    }

                    string body = "";
                    if (contentLength > 0 && contentLength < 100 * 1024 * 1024)
                    {
                        byte[] bodyBytes = new byte[contentLength];
                        int preRead = totalReadBuf - headerEnd;
                        int totalRead = 0;
                        if (preRead > 0)
                        {
                            int toCopy = Math.Min(preRead, contentLength);
                            Buffer.BlockCopy(headerBuf, headerEnd, bodyBytes, 0, toCopy);
                            totalRead = toCopy;
                        }
                        while (totalRead < contentLength)
                        {
                            int r = stream.Read(bodyBytes, totalRead, contentLength - totalRead);
                            if (r <= 0) break;
                            totalRead += r;
                        }
                        body = Utf8NoBom.GetString(bodyBytes, 0, totalRead);
                    }

                    LastActivityUtc = DateTime.UtcNow;
                    AnyClientConnected = true;

                    RouteRequest(stream, method, path, queryStr, headers, body);

                    try { stream.Flush(); } catch { }
                    try { client.Client.Shutdown(SocketShutdown.Send); } catch { }
                }
            }
            catch { }
            finally
            {
                CurrentRequestOrigin = null;
                CurrentExtraResponseHeaders = null;
                try { client.Close(); } catch { }
            }
        }

        // ================= ENTERPRISE PBKDF2-SHA256 & DPAPI AUTH ENGINE =================
        private static byte[] Pbkdf2HmacSha256(string password, byte[] salt, int iterations, int outputBytes)
        {
            byte[] passBytes = Utf8NoBom.GetBytes(password ?? "");
            using (Rfc2898DeriveBytes pb = new Rfc2898DeriveBytes(passBytes, salt, iterations, HashAlgorithmName.SHA256))
            {
                return pb.GetBytes(outputBytes);
            }
        }

        private static bool FixedTimeEquals(byte[] a, byte[] b)
        {
            if (a == null || b == null) return false;
            int diff = a.Length ^ b.Length;
            int minLen = Math.Min(a.Length, b.Length);
            for (int i = 0; i < minLen; i++) diff |= (a[i] ^ b[i]);
            return diff == 0;
        }

        private static void CreatePasswordHash(string password, out string saltB64, out string hashB64, out int iterations)
        {
            iterations = 100000;
            byte[] salt = new byte[16];
            using (RNGCryptoServiceProvider rng = new RNGCryptoServiceProvider())
            {
                rng.GetBytes(salt);
            }
            byte[] hash = Pbkdf2HmacSha256(password ?? "", salt, iterations, 32);
            saltB64 = Convert.ToBase64String(salt);
            hashB64 = Convert.ToBase64String(hash);
        }

        private static bool VerifyPasswordHash(string password, string saltB64, string hashB64, int iterations)
        {
            if (string.IsNullOrEmpty(password) || string.IsNullOrEmpty(saltB64) || string.IsNullOrEmpty(hashB64)) return false;
            if (iterations < 1000 || iterations > 2000000) iterations = 100000;
            try
            {
                byte[] salt = Convert.FromBase64String(saltB64);
                byte[] expected = Convert.FromBase64String(hashB64);
                byte[] actual = Pbkdf2HmacSha256(password, salt, iterations, expected.Length);
                return FixedTimeEquals(actual, expected);
            }
            catch
            {
                return false;
            }
        }

        private static Dictionary<string, object> LoadConfigDictLocked()
        {
            string cfgFile = Path.Combine(AppDir ?? AppDomain.CurrentDomain.BaseDirectory, "config.json");
            JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 20 * 1024 * 1024 };
            if (!File.Exists(cfgFile)) return new Dictionary<string, object>();
            try
            {
                string raw = File.ReadAllText(cfgFile, Utf8NoBom);
                if (raw.Length > 0 && raw[0] == '\uFEFF') raw = raw.Substring(1);
                var d = jss.Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(raw) ? "{}" : raw);
                return d ?? new Dictionary<string, object>();
            }
            catch
            {
                return new Dictionary<string, object>();
            }
        }

        private static void SaveConfigDictLocked(Dictionary<string, object> dict)
        {
            string cfgFile = Path.Combine(AppDir ?? AppDomain.CurrentDomain.BaseDirectory, "config.json");
            string tmpFile = Path.Combine(AppDir ?? AppDomain.CurrentDomain.BaseDirectory, "config.tmp.json");
            JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 20 * 1024 * 1024 };
            string json = jss.Serialize(dict ?? new Dictionary<string, object>());
            File.WriteAllText(tmpFile, json, Utf8NoBom);
            if (File.Exists(cfgFile))
            {
                try { File.Replace(tmpFile, cfgFile, null, true); return; } catch { }
            }
            File.Copy(tmpFile, cfgFile, true);
            try { File.Delete(tmpFile); } catch { }
        }

        private static Dictionary<string, object> DefaultProfileDict(bool isAdmin)
        {
            if (isAdmin)
            {
                return new Dictionary<string, object>
                {
                    { "displayName", "Admin" },
                    { "title", "المدير العام" },
                    { "avatarEmoji", "👑" }
                };
            }
            return new Dictionary<string, object>
            {
                { "displayName", "فريق العمل الموحد" },
                { "title", "تشغيل الأوردرات والمناديب" },
                { "avatarEmoji", "👤" }
            };
        }

        private static Dictionary<string, object> EnsureAuthDictStructure(Dictionary<string, object> cfg, out bool modified)
        {
            modified = false;
            Dictionary<string, object> auth = null;
            if (cfg.ContainsKey("auth") && cfg["auth"] is Dictionary<string, object>)
            {
                auth = (Dictionary<string, object>)cfg["auth"];
            }
            if (auth == null)
            {
                auth = new Dictionary<string, object>();
                cfg["auth"] = auth;
                modified = true;
            }

            if (!auth.ContainsKey("enabled") || !(auth["enabled"] is bool) || !(bool)auth["enabled"])
            {
                auth["enabled"] = true;
                modified = true;
            }
            if (!auth.ContainsKey("version") || Convert.ToString(auth["version"]) != "2")
            {
                auth["version"] = 2;
                modified = true;
            }

            string uUser = auth.ContainsKey("unifiedUsername") ? Convert.ToString(auth["unifiedUsername"]).Trim() : "";
            if (string.IsNullOrEmpty(uUser)) { uUser = "staff"; auth["unifiedUsername"] = uUser; modified = true; }
            string aUser = auth.ContainsKey("adminUsername") ? Convert.ToString(auth["adminUsername"]).Trim() : "";
            if (string.IsNullOrEmpty(aUser)) { aUser = "admin"; auth["adminUsername"] = aUser; modified = true; }

            string plainU = auth.ContainsKey("unifiedPassword") ? Convert.ToString(auth["unifiedPassword"]) : "";
            string plainA = auth.ContainsKey("adminPassword") ? Convert.ToString(auth["adminPassword"]) : "";

            string uSalt = auth.ContainsKey("unifiedPassSalt") ? Convert.ToString(auth["unifiedPassSalt"]) : "";
            string uHash = auth.ContainsKey("unifiedPassHash") ? Convert.ToString(auth["unifiedPassHash"]) : "";
            if (string.IsNullOrEmpty(uSalt) || string.IsNullOrEmpty(uHash) || !string.IsNullOrEmpty(plainU))
            {
                string srcPass = !string.IsNullOrEmpty(plainU) ? plainU : "ChangeStaff@2026";
                string s, h; int it;
                CreatePasswordHash(srcPass, out s, out h, out it);
                auth["unifiedPassSalt"] = s;
                auth["unifiedPassHash"] = h;
                auth["unifiedPassIter"] = it;
                modified = true;
            }
            if (auth.ContainsKey("unifiedPassword"))
            {
                auth.Remove("unifiedPassword");
                modified = true;
            }

            string aSalt = auth.ContainsKey("adminPassSalt") ? Convert.ToString(auth["adminPassSalt"]) : "";
            string aHash = auth.ContainsKey("adminPassHash") ? Convert.ToString(auth["adminPassHash"]) : "";
            if (string.IsNullOrEmpty(aSalt) || string.IsNullOrEmpty(aHash) || !string.IsNullOrEmpty(plainA))
            {
                string srcPass = !string.IsNullOrEmpty(plainA) ? plainA : "ChangeAdmin@2026";
                string s, h; int it;
                CreatePasswordHash(srcPass, out s, out h, out it);
                auth["adminPassSalt"] = s;
                auth["adminPassHash"] = h;
                auth["adminPassIter"] = it;
                modified = true;
            }
            if (auth.ContainsKey("adminPassword"))
            {
                auth.Remove("adminPassword");
                modified = true;
            }

            if (!auth.ContainsKey("profile") || !(auth["profile"] is Dictionary<string, object>))
            {
                auth["profile"] = DefaultProfileDict(true);
                modified = true;
            }
            if (!auth.ContainsKey("staffProfile") || !(auth["staffProfile"] is Dictionary<string, object>))
            {
                auth["staffProfile"] = DefaultProfileDict(false);
                modified = true;
            }

            return auth;
        }

        private static void EnsureAuthInitialized()
        {
            lock (ConfigLock)
            {
                var cfg = LoadConfigDictLocked();
                bool modifiedAuth, modifiedLic;
                EnsureAuthDictStructure(cfg, out modifiedAuth);
                EnsureLicenseDictStructure(cfg, out modifiedLic);
                if (modifiedAuth || modifiedLic)
                {
                    SaveConfigDictLocked(cfg);
                    Log("[SECURITY] Initialized auth & serial licensing (PBKDF2-HMAC-SHA256) in config.json.");
                }
            }
        }

        // ================= SERIAL NUMBER LICENSING ENGINE (PBKDF2-SHA256 + MACHINE-BOUND DPAPI) =================
        private static string NormalizeSerialInput(string raw)
        {
            if (string.IsNullOrEmpty(raw)) return "";
            StringBuilder sb = new StringBuilder();
            string up = raw.Trim().ToUpperInvariant();
            for (int i = 0; i < up.Length; i++)
            {
                char c = up[i];
                if ((c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9')) sb.Append(c);
            }
            return sb.ToString();
        }

        private static string MaskSerialForHint(string raw)
        {
            string norm = NormalizeSerialInput(raw);
            if (norm.Length <= 4) return "SSP-••••";
            string last4 = norm.Substring(norm.Length - 4);
            return "SSP-••••-••••-••••-" + last4;
        }

        private static string GenerateCryptoSerial()
        {
            const string alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
            byte[] buf = new byte[16];
            using (RNGCryptoServiceProvider rng = new RNGCryptoServiceProvider())
            {
                rng.GetBytes(buf);
            }
            StringBuilder sb = new StringBuilder("SSP");
            for (int i = 0; i < 16; i++)
            {
                if (i % 4 == 0) sb.Append('-');
                sb.Append(alphabet[buf[i] % alphabet.Length]);
            }
            return sb.ToString();
        }

        private static string ComputeMachineFingerprint()
        {
            if (!string.IsNullOrEmpty(CachedMachineFingerprint)) return CachedMachineFingerprint;
            string regGuid = "";
            try
            {
                object v = Microsoft.Win32.Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Cryptography", "MachineGuid", "");
                if (v != null) regGuid = Convert.ToString(v).Trim();
            }
            catch { }
            string raw = string.Join("|", new string[]
            {
                "SSP_v6_MFP",
                regGuid,
                Environment.MachineName ?? "",
                Environment.UserName ?? "",
                Environment.OSVersion.VersionString ?? ""
            });
            using (SHA256 sha = SHA256.Create())
            {
                byte[] h = sha.ComputeHash(Utf8NoBom.GetBytes(raw));
                CachedMachineFingerprint = BitConverter.ToString(h).Replace("-", "").ToLowerInvariant();
            }
            return CachedMachineFingerprint;
        }

        private static string GetDpapiLicenseFilePath()
        {
            if (IsHeadlessTestMode)
            {
                return Path.Combine(AppDir ?? AppDomain.CurrentDomain.BaseDirectory, ".test_dpapi_license.dat");
            }
            string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SenderShippingPro");
            return Path.Combine(dir, "license_activation.dat");
        }

        private static string ComputeSerialEntryFingerprint(Dictionary<string, object> slot)
        {
            if (slot == null) return "";
            string id = slot.ContainsKey("id") ? Convert.ToString(slot["id"]) : "";
            string salt = slot.ContainsKey("salt") ? Convert.ToString(slot["salt"]) : "";
            string hash = slot.ContainsKey("hash") ? Convert.ToString(slot["hash"]) : "";
            using (SHA256 sha = SHA256.Create())
            {
                byte[] h = sha.ComputeHash(Utf8NoBom.GetBytes(id + "|" + salt + "|" + hash));
                return Convert.ToBase64String(h, 0, 16);
            }
        }

        private static Dictionary<string, object> EnsureLicenseDictStructure(Dictionary<string, object> cfg, out bool modified)
        {
            modified = false;
            Dictionary<string, object> lic = null;
            if (cfg.ContainsKey("license") && cfg["license"] is Dictionary<string, object>)
            {
                lic = (Dictionary<string, object>)cfg["license"];
            }
            if (lic == null)
            {
                lic = new Dictionary<string, object>();
                cfg["license"] = lic;
                modified = true;
            }
            if (!lic.ContainsKey("enforced") || !(lic["enforced"] is bool) || !(bool)lic["enforced"])
            {
                lic["enforced"] = true;
                modified = true;
            }
            if (!lic.ContainsKey("version") || Convert.ToString(lic["version"]) != "1")
            {
                lic["version"] = 1;
                modified = true;
            }
            if (!lic.ContainsKey("requireEveryLaunch") || !(lic["requireEveryLaunch"] is bool))
            {
                lic["requireEveryLaunch"] = false;
                modified = true;
            }

            List<Dictionary<string, object>> cleanSlots = new List<Dictionary<string, object>>();
            if (lic.ContainsKey("serials") && lic["serials"] is IList)
            {
                IList rawList = (IList)lic["serials"];
                int autoNum = 1;
                foreach (object o in rawList)
                {
                    var d = o as Dictionary<string, object>;
                    if (d == null) { modified = true; continue; }
                    string id = d.ContainsKey("id") ? Convert.ToString(d["id"]).Trim() : ("SSP-" + autoNum.ToString("D2"));
                    string label = d.ContainsKey("label") ? Convert.ToString(d["label"]).Trim() : ("ترخيص #" + autoNum);
                    string hint = d.ContainsKey("hint") ? Convert.ToString(d["hint"]).Trim() : "";
                    string salt = d.ContainsKey("salt") ? Convert.ToString(d["salt"]) : "";
                    string hash = d.ContainsKey("hash") ? Convert.ToString(d["hash"]) : "";
                    int iter = 100000;
                    if (d.ContainsKey("iter")) int.TryParse(Convert.ToString(d["iter"]), out iter);
                    if (iter < 10000) iter = 100000;
                    bool enabled = !d.ContainsKey("enabled") || !(d["enabled"] is bool) || (bool)d["enabled"];
                    string createdAt = d.ContainsKey("createdAt") ? Convert.ToString(d["createdAt"]) : DateTime.UtcNow.ToString("yyyy-MM-dd");

                    // Auto-migrate any plaintext serial added manually to config.json into PBKDF2-HMAC-SHA256
                    string plainSer = d.ContainsKey("plain") ? Convert.ToString(d["plain"]) : (d.ContainsKey("serial") ? Convert.ToString(d["serial"]) : "");
                    if (!string.IsNullOrEmpty(plainSer))
                    {
                        string norm = NormalizeSerialInput(plainSer);
                        if (norm.Length >= 8)
                        {
                            CreatePasswordHash(norm, out salt, out hash, out iter);
                            hint = MaskSerialForHint(plainSer);
                            modified = true;
                        }
                    }

                    if (!string.IsNullOrEmpty(salt) && !string.IsNullOrEmpty(hash))
                    {
                        cleanSlots.Add(new Dictionary<string, object>
                        {
                            { "id", id },
                            { "hint", string.IsNullOrEmpty(hint) ? "SSP-••••" : hint },
                            { "label", label },
                            { "salt", salt },
                            { "hash", hash },
                            { "iter", iter },
                            { "enabled", enabled },
                            { "createdAt", createdAt }
                        });
                    }
                    else
                    {
                        modified = true;
                    }
                    autoNum++;
                }
            }

            if (cleanSlots.Count == 0)
            {
                for (int i = 0; i < DefaultLicenseSerialSeeds.Length; i++)
                {
                    string[] s = DefaultLicenseSerialSeeds[i];
                    cleanSlots.Add(new Dictionary<string, object>
                    {
                        { "id", s[0] },
                        { "hint", s[1] },
                        { "label", s[2] },
                        { "salt", s[3] },
                        { "hash", s[4] },
                        { "iter", int.Parse(s[5]) },
                        { "enabled", true },
                        { "createdAt", "2026-12-30" }
                    });
                }
                modified = true;
            }
            lic["serials"] = cleanSlots;
            return lic;
        }

        private static List<Dictionary<string, object>> GetLicenseSlotList(Dictionary<string, object> lic)
        {
            List<Dictionary<string, object>> res = new List<Dictionary<string, object>>();
            if (lic == null || !lic.ContainsKey("serials") || !(lic["serials"] is IList)) return res;
            foreach (object o in (IList)lic["serials"])
            {
                var d = o as Dictionary<string, object>;
                if (d != null) res.Add(d);
            }
            return res;
        }

        private static Dictionary<string, object> FindActiveEnabledSlot(Dictionary<string, object> lic, string sid, string fp)
        {
            if (string.IsNullOrEmpty(sid) || string.IsNullOrEmpty(fp)) return null;
            var slots = GetLicenseSlotList(lic);
            for (int i = 0; i < slots.Count; i++)
            {
                var s = slots[i];
                bool en = !s.ContainsKey("enabled") || !(s["enabled"] is bool) || (bool)s["enabled"];
                if (!en) continue;
                string id = s.ContainsKey("id") ? Convert.ToString(s["id"]) : "";
                if (string.Equals(id, sid, StringComparison.OrdinalIgnoreCase) &&
                    string.Equals(ComputeSerialEntryFingerprint(s), fp, StringComparison.Ordinal))
                {
                    return s;
                }
            }
            return null;
        }

        private static void DpapiSaveLicenseActivation(string sid, string fp, string hint)
        {
            try
            {
                string path = GetDpapiLicenseFilePath();
                string dir = Path.GetDirectoryName(path);
                if (!string.IsNullOrEmpty(dir) && !Directory.Exists(dir)) Directory.CreateDirectory(dir);
                JavaScriptSerializer jss = new JavaScriptSerializer();
                string json = jss.Serialize(new Dictionary<string, object>
                {
                    { "sid", sid ?? "" },
                    { "fp", fp ?? "" },
                    { "hint", hint ?? "" },
                    { "mfp", ComputeMachineFingerprint() },
                    { "at", DateTime.UtcNow.ToString("O") }
                });
                byte[] cipher = ProtectedData.Protect(Utf8NoBom.GetBytes(json), DpapiLicenseEntropy, DataProtectionScope.CurrentUser);
                File.WriteAllBytes(path, cipher);
            }
            catch (Exception ex)
            {
                Log("[LICENSE_DPAPI_SAVE_ERR] " + ex.Message);
            }
        }

        private static void DpapiDeleteLicenseActivation()
        {
            try
            {
                string path = GetDpapiLicenseFilePath();
                if (File.Exists(path)) File.Delete(path);
            }
            catch { }
        }

        private static bool CheckMachineLicenseStatus(Dictionary<string, object> lic, out string activeId, out string activeHint, out bool requireEveryLaunch)
        {
            activeId = "";
            activeHint = "";
            requireEveryLaunch = lic != null && lic.ContainsKey("requireEveryLaunch") && lic["requireEveryLaunch"] is bool && (bool)lic["requireEveryLaunch"];

            lock (LicenseLock)
            {
                if (!string.IsNullOrEmpty(SessionActivatedSerialId) && !string.IsNullOrEmpty(SessionActivatedSerialFp))
                {
                    var liveSlot = FindActiveEnabledSlot(lic, SessionActivatedSerialId, SessionActivatedSerialFp);
                    if (liveSlot != null)
                    {
                        activeId = SessionActivatedSerialId;
                        activeHint = liveSlot.ContainsKey("hint") ? Convert.ToString(liveSlot["hint"]) : SessionActivatedSerialHint;
                        return true;
                    }
                    // Serial was revoked or changed by admin — clear immediately!
                    SessionActivatedSerialId = "";
                    SessionActivatedSerialFp = "";
                    SessionActivatedSerialHint = "";
                }

                if (requireEveryLaunch) return false;

                try
                {
                    string path = GetDpapiLicenseFilePath();
                    if (!File.Exists(path)) return false;
                    byte[] cipher = File.ReadAllBytes(path);
                    byte[] plain = ProtectedData.Unprotect(cipher, DpapiLicenseEntropy, DataProtectionScope.CurrentUser);
                    var d = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(Utf8NoBom.GetString(plain));
                    if (d == null) { DpapiDeleteLicenseActivation(); return false; }

                    string sid = d.ContainsKey("sid") ? Convert.ToString(d["sid"]) : "";
                    string fp = d.ContainsKey("fp") ? Convert.ToString(d["fp"]) : "";
                    string mfp = d.ContainsKey("mfp") ? Convert.ToString(d["mfp"]) : "";
                    if (!string.Equals(mfp, ComputeMachineFingerprint(), StringComparison.Ordinal))
                    {
                        DpapiDeleteLicenseActivation();
                        return false;
                    }
                    var slot = FindActiveEnabledSlot(lic, sid, fp);
                    if (slot != null)
                    {
                        activeId = sid;
                        activeHint = slot.ContainsKey("hint") ? Convert.ToString(slot["hint"]) : "";
                        SessionActivatedSerialId = sid;
                        SessionActivatedSerialFp = fp;
                        SessionActivatedSerialHint = activeHint;
                        return true;
                    }
                    // Serial was revoked/replaced by Admin!
                    DpapiDeleteLicenseActivation();
                    return false;
                }
                catch
                {
                    return false;
                }
            }
        }

        private static bool IsMachineCurrentlyLicensed(out string activeId, out string activeHint, out bool requireEveryLaunch)
        {
            Dictionary<string, object> lic;
            lock (ConfigLock)
            {
                var cfg = LoadConfigDictLocked();
                bool mod;
                lic = EnsureLicenseDictStructure(cfg, out mod);
                if (mod) SaveConfigDictLocked(cfg);
            }
            return CheckMachineLicenseStatus(lic, out activeId, out activeHint, out requireEveryLaunch);
        }

        private static List<Dictionary<string, object>> BuildSafeLicenseSlots(Dictionary<string, object> lic)
        {
            var outList = new List<Dictionary<string, object>>();
            var slots = GetLicenseSlotList(lic);
            for (int i = 0; i < slots.Count; i++)
            {
                var s = slots[i];
                outList.Add(new Dictionary<string, object>
                {
                    { "id", s.ContainsKey("id") ? Convert.ToString(s["id"]) : "" },
                    { "hint", s.ContainsKey("hint") ? Convert.ToString(s["hint"]) : "" },
                    { "label", s.ContainsKey("label") ? Convert.ToString(s["label"]) : "" },
                    { "enabled", !s.ContainsKey("enabled") || !(s["enabled"] is bool) || (bool)s["enabled"] },
                    { "createdAt", s.ContainsKey("createdAt") ? Convert.ToString(s["createdAt"]) : "" }
                });
            }
            return outList;
        }

        private static void HandleLicenseStatus(NetworkStream stream)
        {
            string activeId, activeHint;
            bool reqEvery;
            bool licensed = IsMachineCurrentlyLicensed(out activeId, out activeHint, out reqEvery);
            int lockRem = 0;
            lock (LicenseLock)
            {
                if (SerialLockoutUntilUtc > DateTime.UtcNow)
                {
                    lockRem = (int)Math.Ceiling((SerialLockoutUntilUtc - DateTime.UtcNow).TotalSeconds);
                }
            }
            var payload = new Dictionary<string, object>
            {
                { "success", true },
                { "licensed", licensed },
                { "activeSerialId", licensed ? activeId : "" },
                { "activeSerialHint", licensed ? activeHint : "" },
                { "requireEveryLaunch", reqEvery },
                { "lockoutSeconds", lockRem },
                { "appName", AppDisplayName },
                { "version", AppVersionStr },
                { "copyright", AppCopyrightStr }
            };
            SendResponse(stream, "200 OK", "application/json; charset=utf-8", new JavaScriptSerializer().Serialize(payload));
        }

        private static void HandleLicenseActivate(NetworkStream stream, string body)
        {
            JavaScriptSerializer jss = new JavaScriptSerializer();
            int lockRem = 0;
            lock (LicenseLock)
            {
                if (SerialLockoutUntilUtc > DateTime.UtcNow)
                {
                    lockRem = (int)Math.Ceiling((SerialLockoutUntilUtc - DateTime.UtcNow).TotalSeconds);
                }
            }
            if (lockRem > 0)
            {
                SendResponse(stream, "429 Too Many Requests", "application/json; charset=utf-8", jss.Serialize(new Dictionary<string, object>
                {
                    { "success", false },
                    { "lockedOut", true },
                    { "retryAfterSec", lockRem },
                    { "error", "تم إيقاف محاولات التفعيل مؤقتاً للحماية — انتظر " + lockRem + " ثانية" }
                }));
                return;
            }

            var req = jss.Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(body) ? "{}" : body);
            string rawSerial = req != null && req.ContainsKey("serial") ? Convert.ToString(req["serial"]) : "";
            string normSerial = NormalizeSerialInput(rawSerial);
            if (normSerial.Length < 8)
            {
                SendResponse(stream, "400 Bad Request", "application/json; charset=utf-8", jss.Serialize(new Dictionary<string, object>
                {
                    { "success", false },
                    { "error", "يرجى إدخال سيريال تفعيل صحيح (مثال: SSP-XXXX-XXXX-XXXX-XXXX)" }
                }));
                return;
            }

            Dictionary<string, object> lic;
            lock (ConfigLock)
            {
                var cfg = LoadConfigDictLocked();
                bool mod;
                lic = EnsureLicenseDictStructure(cfg, out mod);
                if (mod) SaveConfigDictLocked(cfg);
            }

            var slots = GetLicenseSlotList(lic);
            Dictionary<string, object> matchedSlot = null;
            for (int i = 0; i < slots.Count; i++)
            {
                var s = slots[i];
                bool en = !s.ContainsKey("enabled") || !(s["enabled"] is bool) || (bool)s["enabled"];
                if (!en) continue;
                string salt = s.ContainsKey("salt") ? Convert.ToString(s["salt"]) : "";
                string hash = s.ContainsKey("hash") ? Convert.ToString(s["hash"]) : "";
                int iter = 100000;
                if (s.ContainsKey("iter")) int.TryParse(Convert.ToString(s["iter"]), out iter);
                if (VerifyPasswordHash(normSerial, salt, hash, iter))
                {
                    matchedSlot = s;
                    break;
                }
            }

            if (matchedSlot == null)
            {
                int fails;
                int lockedFor = 0;
                lock (LicenseLock)
                {
                    ConsecutiveFailedSerials++;
                    fails = ConsecutiveFailedSerials;
                    if (fails >= 5)
                    {
                        SerialLockoutUntilUtc = DateTime.UtcNow.AddSeconds(60);
                        lockedFor = 60;
                    }
                }
                Log("[LICENSE_FAIL] Invalid serial attempt #" + fails);
                Thread.Sleep(Math.Min(1800, fails * 350));
                string errMsg = lockedFor > 0
                    ? "تم حظر محاولات التفعيل لمدة 60 ثانية بعد 5 محاولات خاطئة"
                    : "السيريال غير صحيح أو تم إيقافه من الإدارة (محاولة " + fails + " من 5)";
                SendResponse(stream, lockedFor > 0 ? "429 Too Many Requests" : "401 Unauthorized", "application/json; charset=utf-8", jss.Serialize(new Dictionary<string, object>
                {
                    { "success", false },
                    { "lockedOut", lockedFor > 0 },
                    { "retryAfterSec", lockedFor },
                    { "failedAttempts", fails },
                    { "error", errMsg }
                }));
                return;
            }

            string sid = matchedSlot.ContainsKey("id") ? Convert.ToString(matchedSlot["id"]) : "";
            string hint = matchedSlot.ContainsKey("hint") ? Convert.ToString(matchedSlot["hint"]) : MaskSerialForHint(rawSerial);
            string fp = ComputeSerialEntryFingerprint(matchedSlot);
            bool reqEvery = lic.ContainsKey("requireEveryLaunch") && lic["requireEveryLaunch"] is bool && (bool)lic["requireEveryLaunch"];

            lock (LicenseLock)
            {
                ConsecutiveFailedSerials = 0;
                SerialLockoutUntilUtc = DateTime.MinValue;
                SessionActivatedSerialId = sid;
                SessionActivatedSerialFp = fp;
                SessionActivatedSerialHint = hint;
                if (!reqEvery)
                {
                    DpapiSaveLicenseActivation(sid, fp, hint);
                }
                else
                {
                    DpapiDeleteLicenseActivation();
                }
            }

            Log("[LICENSE_OK] Activated with slot=" + sid + " hint=" + hint + " reqEvery=" + reqEvery);
            SendResponse(stream, "200 OK", "application/json; charset=utf-8", jss.Serialize(new Dictionary<string, object>
            {
                { "success", true },
                { "licensed", true },
                { "serialId", sid },
                { "serialHint", hint },
                { "requireEveryLaunch", reqEvery }
            }));
        }

        private static void HandleLicenseDeactivate(NetworkStream stream)
        {
            lock (LicenseLock)
            {
                SessionActivatedSerialId = "";
                SessionActivatedSerialFp = "";
                SessionActivatedSerialHint = "";
                DpapiDeleteLicenseActivation();
            }
            lock (AuthLock)
            {
                ActiveSessions.Clear();
            }
            Log("[LICENSE_DEACTIVATE] Local license activation cleared and sessions locked.");
            SendResponse(stream, "200 OK", "application/json; charset=utf-8", "{\"success\":true,\"licensed\":false}");
        }

        private static void HandleLicenseList(NetworkStream stream, AuthSessionInfo sess)
        {
            if (sess == null || sess.Role != "admin")
            {
                SendResponse(stream, "403 Forbidden", "application/json; charset=utf-8", "{\"success\":false,\"error\":\"إدارة السيريالات والتراخيص متاحة للأدمن فقط\"}");
                return;
            }
            Dictionary<string, object> lic;
            lock (ConfigLock)
            {
                var cfg = LoadConfigDictLocked();
                bool mod;
                lic = EnsureLicenseDictStructure(cfg, out mod);
                if (mod) SaveConfigDictLocked(cfg);
            }
            string activeId, activeHint;
            bool reqEvery;
            CheckMachineLicenseStatus(lic, out activeId, out activeHint, out reqEvery);
            var payload = new Dictionary<string, object>
            {
                { "success", true },
                { "activeSerialId", activeId },
                { "activeSerialHint", activeHint },
                { "requireEveryLaunch", reqEvery },
                { "serials", BuildSafeLicenseSlots(lic) }
            };
            SendResponse(stream, "200 OK", "application/json; charset=utf-8", new JavaScriptSerializer().Serialize(payload));
        }

        private static void HandleLicenseManage(NetworkStream stream, AuthSessionInfo sess, string body)
        {
            JavaScriptSerializer jss = new JavaScriptSerializer();
            if (sess == null || sess.Role != "admin")
            {
                SendResponse(stream, "403 Forbidden", "application/json; charset=utf-8", "{\"success\":false,\"error\":\"إدارة السيريالات متاحة للأدمن فقط\"}");
                return;
            }
            var req = jss.Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(body) ? "{}" : body);
            if (req == null) { SendJsonError(stream, "Invalid payload"); return; }

            string action = req.ContainsKey("action") ? Convert.ToString(req["action"]).Trim().ToLowerInvariant() : "";
            string curAdminPass = req.ContainsKey("currentAdminPassword") ? Convert.ToString(req["currentAdminPassword"]) : "";

            string generatedSerial = "";
            List<Dictionary<string, object>> generatedBatch = null;
            List<Dictionary<string, object>> safeSlots = null;
            bool reqEveryOut = false;

            lock (ConfigLock)
            {
                var cfg = LoadConfigDictLocked();
                bool modAuth, modLic;
                var auth = EnsureAuthDictStructure(cfg, out modAuth);
                var lic = EnsureLicenseDictStructure(cfg, out modLic);

                string aUser = auth.ContainsKey("adminUsername") ? Convert.ToString(auth["adminUsername"]) : "admin";
                string chkRole, chkUser;
                if (string.IsNullOrEmpty(curAdminPass) || !VerifyCredentialsAgainstAuth(auth, aUser, curAdminPass, out chkRole, out chkUser) || chkRole != "admin")
                {
                    SendResponse(stream, "403 Forbidden", "application/json; charset=utf-8", "{\"success\":false,\"error\":\"كلمة مرور الأدمن الحالية غير صحيحة — مطلوبة لتعديل السيريالات\"}");
                    return;
                }

                var slots = GetLicenseSlotList(lic);

                if (action == "add")
                {
                    string customSer = req.ContainsKey("serial") ? Convert.ToString(req["serial"]).Trim() : "";
                    string label = req.ContainsKey("label") ? Convert.ToString(req["label"]).Trim() : "";
                    string plainSer = string.IsNullOrEmpty(customSer) ? GenerateCryptoSerial() : customSer.ToUpperInvariant();
                    string norm = NormalizeSerialInput(plainSer);
                    if (norm.Length < 10)
                    {
                        SendResponse(stream, "400 Bad Request", "application/json; charset=utf-8", "{\"success\":false,\"error\":\"السيريال قصير جداً — الحد الأدنى 10 أحرف/أرقام\"}");
                        return;
                    }
                    int nextNum = slots.Count + 1;
                    string newId = "SSP-" + nextNum.ToString("D2");
                    while (slots.Exists(delegate(Dictionary<string, object> x) { return string.Equals(Convert.ToString(x["id"]), newId, StringComparison.OrdinalIgnoreCase); }))
                    {
                        nextNum++;
                        newId = "SSP-" + nextNum.ToString("D2");
                    }
                    string s, h; int it;
                    CreatePasswordHash(norm, out s, out h, out it);
                    slots.Add(new Dictionary<string, object>
                    {
                        { "id", newId },
                        { "hint", MaskSerialForHint(plainSer) },
                        { "label", string.IsNullOrEmpty(label) ? ("ترخيص #" + nextNum) : label },
                        { "salt", s },
                        { "hash", h },
                        { "iter", it },
                        { "enabled", true },
                        { "createdAt", DateTime.UtcNow.ToString("yyyy-MM-dd") }
                    });
                    generatedSerial = plainSer;
                }
                else if (action == "replace")
                {
                    string targetId = req.ContainsKey("serialId") ? Convert.ToString(req["serialId"]).Trim() : "";
                    var slot = slots.Find(delegate(Dictionary<string, object> x) { return string.Equals(Convert.ToString(x["id"]), targetId, StringComparison.OrdinalIgnoreCase); });
                    if (slot == null) { SendJsonError(stream, "السيريال غير موجود"); return; }
                    string customSer = req.ContainsKey("serial") ? Convert.ToString(req["serial"]).Trim() : "";
                    string plainSer = string.IsNullOrEmpty(customSer) ? GenerateCryptoSerial() : customSer.ToUpperInvariant();
                    string norm = NormalizeSerialInput(plainSer);
                    if (norm.Length < 10) { SendJsonError(stream, "السيريال قصير جداً (الحد الأدنى 10 أحرف/أرقام)"); return; }
                    string s, h; int it;
                    CreatePasswordHash(norm, out s, out h, out it);
                    slot["salt"] = s;
                    slot["hash"] = h;
                    slot["iter"] = it;
                    slot["hint"] = MaskSerialForHint(plainSer);
                    slot["enabled"] = true;
                    slot["createdAt"] = DateTime.UtcNow.ToString("yyyy-MM-dd");
                    if (req.ContainsKey("label") && !string.IsNullOrEmpty(Convert.ToString(req["label"]).Trim()))
                    {
                        slot["label"] = Convert.ToString(req["label"]).Trim();
                    }
                    generatedSerial = plainSer;
                }
                else if (action == "toggle")
                {
                    string targetId = req.ContainsKey("serialId") ? Convert.ToString(req["serialId"]).Trim() : "";
                    var slot = slots.Find(delegate(Dictionary<string, object> x) { return string.Equals(Convert.ToString(x["id"]), targetId, StringComparison.OrdinalIgnoreCase); });
                    if (slot == null) { SendJsonError(stream, "السيريال غير موجود"); return; }
                    bool curEn = !slot.ContainsKey("enabled") || !(slot["enabled"] is bool) || (bool)slot["enabled"];
                    if (curEn)
                    {
                        int enabledCnt = 0;
                        foreach (var x in slots) { if (!x.ContainsKey("enabled") || !(x["enabled"] is bool) || (bool)x["enabled"]) enabledCnt++; }
                        if (enabledCnt <= 1)
                        {
                            SendResponse(stream, "400 Bad Request", "application/json; charset=utf-8", "{\"success\":false,\"error\":\"لا يمكن تعطيل آخر سيريال نشط حتى لا يُقفل البرنامج\"}");
                            return;
                        }
                    }
                    slot["enabled"] = !curEn;
                }
                else if (action == "rename")
                {
                    string targetId = req.ContainsKey("serialId") ? Convert.ToString(req["serialId"]).Trim() : "";
                    string label = req.ContainsKey("label") ? Convert.ToString(req["label"]).Trim() : "";
                    var slot = slots.Find(delegate(Dictionary<string, object> x) { return string.Equals(Convert.ToString(x["id"]), targetId, StringComparison.OrdinalIgnoreCase); });
                    if (slot == null) { SendJsonError(stream, "السيريال غير موجود"); return; }
                    if (!string.IsNullOrEmpty(label)) slot["label"] = label;
                }
                else if (action == "delete")
                {
                    string targetId = req.ContainsKey("serialId") ? Convert.ToString(req["serialId"]).Trim() : "";
                    var slot = slots.Find(delegate(Dictionary<string, object> x) { return string.Equals(Convert.ToString(x["id"]), targetId, StringComparison.OrdinalIgnoreCase); });
                    if (slot == null) { SendJsonError(stream, "السيريال غير موجود"); return; }
                    int enabledOther = 0;
                    foreach (var x in slots)
                    {
                        if (x == slot) continue;
                        if (!x.ContainsKey("enabled") || !(x["enabled"] is bool) || (bool)x["enabled"]) enabledOther++;
                    }
                    if (enabledOther < 1)
                    {
                        SendResponse(stream, "400 Bad Request", "application/json; charset=utf-8", "{\"success\":false,\"error\":\"لا يمكن حذف آخر سيريال نشط\"}");
                        return;
                    }
                    slots.Remove(slot);
                }
                else if (action == "regenerate_all")
                {
                    int count = 10;
                    if (req.ContainsKey("count")) int.TryParse(Convert.ToString(req["count"]), out count);
                    if (count < 1) count = 1;
                    if (count > 25) count = 25;
                    slots.Clear();
                    generatedBatch = new List<Dictionary<string, object>>();
                    for (int i = 1; i <= count; i++)
                    {
                        string plainSer = GenerateCryptoSerial();
                        string norm = NormalizeSerialInput(plainSer);
                        string s, h; int it;
                        CreatePasswordHash(norm, out s, out h, out it);
                        string id = "SSP-" + i.ToString("D2");
                        string hint = MaskSerialForHint(plainSer);
                        var entry = new Dictionary<string, object>
                        {
                            { "id", id },
                            { "hint", hint },
                            { "label", "ترخيص #" + i },
                            { "salt", s },
                            { "hash", h },
                            { "iter", it },
                            { "enabled", true },
                            { "createdAt", DateTime.UtcNow.ToString("yyyy-MM-dd") }
                        };
                        slots.Add(entry);
                        generatedBatch.Add(new Dictionary<string, object> { { "id", id }, { "serial", plainSer }, { "hint", hint } });
                    }
                    // Auto-bind current Admin's machine to Slot #1 so admin isn't locked out mid-edit
                    var firstSlot = slots[0];
                    string fId = Convert.ToString(firstSlot["id"]);
                    string fHint = Convert.ToString(firstSlot["hint"]);
                    string fFp = ComputeSerialEntryFingerprint(firstSlot);
                    bool reqEvery = lic.ContainsKey("requireEveryLaunch") && lic["requireEveryLaunch"] is bool && (bool)lic["requireEveryLaunch"];
                    lock (LicenseLock)
                    {
                        SessionActivatedSerialId = fId;
                        SessionActivatedSerialFp = fFp;
                        SessionActivatedSerialHint = fHint;
                        if (!reqEvery) DpapiSaveLicenseActivation(fId, fFp, fHint);
                    }
                }
                else if (action == "set_policy")
                {
                    bool reqEv = req.ContainsKey("requireEveryLaunch") && req["requireEveryLaunch"] is bool && (bool)req["requireEveryLaunch"];
                    lic["requireEveryLaunch"] = reqEv;
                    if (reqEv) DpapiDeleteLicenseActivation();
                }
                else
                {
                    SendJsonError(stream, "إجراء غير مدعوم");
                    return;
                }

                lic["serials"] = slots;
                cfg["license"] = lic;
                SaveConfigDictLocked(cfg);
                safeSlots = BuildSafeLicenseSlots(lic);
                reqEveryOut = lic.ContainsKey("requireEveryLaunch") && lic["requireEveryLaunch"] is bool && (bool)lic["requireEveryLaunch"];
            }

            Log("[LICENSE_MANAGE] Admin=" + sess.Username + " action=" + action);
            var outObj = new Dictionary<string, object>
            {
                { "success", true },
                { "action", action },
                { "requireEveryLaunch", reqEveryOut },
                { "serials", safeSlots }
            };
            if (!string.IsNullOrEmpty(generatedSerial)) outObj["generatedSerial"] = generatedSerial;
            if (generatedBatch != null) outObj["generatedSerials"] = generatedBatch;
            SendResponse(stream, "200 OK", "application/json; charset=utf-8", jss.Serialize(outObj));
        }

        private static void RefreshTurboConfigCache()
        {
            lock (ConfigLock)
            {
                var cfg = LoadConfigDictLocked();
                CachedCfgTurboEmail = cfg.ContainsKey("turboEmail") ? Convert.ToString(cfg["turboEmail"]).Trim() : "";
                CachedCfgTurboPass = cfg.ContainsKey("turboPassword") ? Convert.ToString(cfg["turboPassword"]) : "";
                string bu = cfg.ContainsKey("baseUrl") ? Convert.ToString(cfg["baseUrl"]).Trim().TrimEnd('/') : "";
                if (!string.IsNullOrEmpty(bu)) CachedCfgBaseUrl = bu;
            }
        }

        private static Dictionary<string, object> BuildSafeAuthMeta(Dictionary<string, object> auth)
        {
            if (auth == null) auth = new Dictionary<string, object>();
            return new Dictionary<string, object>
            {
                { "enabled", true },
                { "version", 2 },
                { "unifiedUsername", auth.ContainsKey("unifiedUsername") ? Convert.ToString(auth["unifiedUsername"]) : "staff" },
                { "adminUsername", auth.ContainsKey("adminUsername") ? Convert.ToString(auth["adminUsername"]) : "admin" },
                { "profile", (auth.ContainsKey("profile") && auth["profile"] is Dictionary<string, object>) ? auth["profile"] : DefaultProfileDict(true) },
                { "staffProfile", (auth.ContainsKey("staffProfile") && auth["staffProfile"] is Dictionary<string, object>) ? auth["staffProfile"] : DefaultProfileDict(false) }
            };
        }

        private static bool VerifyCredentialsAgainstAuth(Dictionary<string, object> auth, string username, string password, out string matchedRole, out string canonicalUsername)
        {
            matchedRole = "";
            canonicalUsername = "";
            if (auth == null || string.IsNullOrEmpty(username) || string.IsNullOrEmpty(password)) return false;

            string uTrim = username.Trim();
            string aUser = auth.ContainsKey("adminUsername") ? Convert.ToString(auth["adminUsername"]).Trim() : "admin";
            string uUser = auth.ContainsKey("unifiedUsername") ? Convert.ToString(auth["unifiedUsername"]).Trim() : "staff";

            string aSalt = auth.ContainsKey("adminPassSalt") ? Convert.ToString(auth["adminPassSalt"]) : "";
            string aHash = auth.ContainsKey("adminPassHash") ? Convert.ToString(auth["adminPassHash"]) : "";
            int aIter = 100000;
            if (auth.ContainsKey("adminPassIter")) int.TryParse(Convert.ToString(auth["adminPassIter"]), out aIter);

            string uSalt = auth.ContainsKey("unifiedPassSalt") ? Convert.ToString(auth["unifiedPassSalt"]) : "";
            string uHash = auth.ContainsKey("unifiedPassHash") ? Convert.ToString(auth["unifiedPassHash"]) : "";
            int uIter = 100000;
            if (auth.ContainsKey("unifiedPassIter")) int.TryParse(Convert.ToString(auth["unifiedPassIter"]), out uIter);

            if (string.Equals(uTrim, aUser, StringComparison.OrdinalIgnoreCase) && VerifyPasswordHash(password, aSalt, aHash, aIter))
            {
                matchedRole = "admin";
                canonicalUsername = aUser;
                return true;
            }
            if (string.Equals(uTrim, uUser, StringComparison.OrdinalIgnoreCase) && VerifyPasswordHash(password, uSalt, uHash, uIter))
            {
                matchedRole = "staff";
                canonicalUsername = uUser;
                return true;
            }
            return false;
        }

        private static string ComputeAuthStateTag(Dictionary<string, object> auth)
        {
            if (auth == null) return "";
            string raw = string.Join("|", new string[]
            {
                auth.ContainsKey("adminUsername") ? Convert.ToString(auth["adminUsername"]) : "",
                auth.ContainsKey("adminPassSalt") ? Convert.ToString(auth["adminPassSalt"]) : "",
                auth.ContainsKey("adminPassHash") ? Convert.ToString(auth["adminPassHash"]) : "",
                auth.ContainsKey("unifiedUsername") ? Convert.ToString(auth["unifiedUsername"]) : "",
                auth.ContainsKey("unifiedPassSalt") ? Convert.ToString(auth["unifiedPassSalt"]) : "",
                auth.ContainsKey("unifiedPassHash") ? Convert.ToString(auth["unifiedPassHash"]) : ""
            });
            using (SHA256 sha = SHA256.Create())
            {
                byte[] h = sha.ComputeHash(Utf8NoBom.GetBytes(raw));
                return Convert.ToBase64String(h, 0, 16);
            }
        }

        private static string GetDpapiCredsFilePath()
        {
            if (IsHeadlessTestMode)
            {
                return Path.Combine(AppDir ?? AppDomain.CurrentDomain.BaseDirectory, ".test_dpapi_saved.dat");
            }
            string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SmartShippingPro");
            return Path.Combine(dir, "saved_login.dat");
        }

        private static void DpapiSaveCredentials(string username, string password, Dictionary<string, object> auth, string roleHint)
        {
            try
            {
                string path = GetDpapiCredsFilePath();
                string dir = Path.GetDirectoryName(path);
                if (!string.IsNullOrEmpty(dir) && !Directory.Exists(dir)) Directory.CreateDirectory(dir);
                JavaScriptSerializer jss = new JavaScriptSerializer();
                string json = jss.Serialize(new Dictionary<string, object>
                {
                    { "u", username ?? "" },
                    { "p", password ?? "" },
                    { "tag", ComputeAuthStateTag(auth) },
                    { "role", roleHint ?? "" },
                    { "at", DateTime.UtcNow.ToString("O") }
                });
                byte[] cipher = ProtectedData.Protect(Utf8NoBom.GetBytes(json), DpapiEntropy, DataProtectionScope.CurrentUser);
                File.WriteAllBytes(path, cipher);
            }
            catch (Exception ex)
            {
                Log("[DPAPI_SAVE_ERR] " + ex.Message);
            }
        }

        private static void DpapiDeleteCredentials()
        {
            try
            {
                string path = GetDpapiCredsFilePath();
                if (File.Exists(path)) File.Delete(path);
            }
            catch { }
        }

        private static bool DpapiTryLoadValidCredentials(Dictionary<string, object> auth, out string savedUser, out string savedPass, out string savedRole, bool skipPbkdfIfTagged)
        {
            savedUser = "";
            savedPass = "";
            savedRole = "";
            try
            {
                string path = GetDpapiCredsFilePath();
                if (!File.Exists(path)) return false;
                byte[] cipher = File.ReadAllBytes(path);
                byte[] plain = ProtectedData.Unprotect(cipher, DpapiEntropy, DataProtectionScope.CurrentUser);
                JavaScriptSerializer jss = new JavaScriptSerializer();
                var d = jss.Deserialize<Dictionary<string, object>>(Utf8NoBom.GetString(plain));
                if (d == null) { DpapiDeleteCredentials(); return false; }
                string u = d.ContainsKey("u") ? Convert.ToString(d["u"]) : "";
                string p = d.ContainsKey("p") ? Convert.ToString(d["p"]) : "";
                string tag = d.ContainsKey("tag") ? Convert.ToString(d["tag"]) : "";
                string roleHint = d.ContainsKey("role") ? Convert.ToString(d["role"]) : "";
                string expectedTag = ComputeAuthStateTag(auth);

                if (skipPbkdfIfTagged && !string.IsNullOrEmpty(tag) && string.Equals(tag, expectedTag, StringComparison.Ordinal))
                {
                    string aUser = auth.ContainsKey("adminUsername") ? Convert.ToString(auth["adminUsername"]).Trim() : "admin";
                    savedUser = u;
                    savedPass = p;
                    savedRole = !string.IsNullOrEmpty(roleHint) ? roleHint : (string.Equals(u.Trim(), aUser, StringComparison.OrdinalIgnoreCase) ? "admin" : "staff");
                    return !string.IsNullOrEmpty(savedUser) && !string.IsNullOrEmpty(savedPass);
                }

                string role, canon;
                if (VerifyCredentialsAgainstAuth(auth, u, p, out role, out canon))
                {
                    savedUser = canon;
                    savedPass = p;
                    savedRole = role;
                    if (!string.Equals(tag, expectedTag, StringComparison.Ordinal))
                    {
                        DpapiSaveCredentials(canon, p, auth, role);
                    }
                    return true;
                }
                DpapiDeleteCredentials();
                return false;
            }
            catch
            {
                return false;
            }
        }

        private static bool DpapiTryLoadValidCredentials(Dictionary<string, object> auth, out string savedUser, out string savedPass, out string savedRole)
        {
            return DpapiTryLoadValidCredentials(auth, out savedUser, out savedPass, out savedRole, false);
        }

        private static AuthSessionInfo TryAuthenticateRequest(Dictionary<string, string> headers, bool allowCookie)
        {
            string token = GetHeaderValue(headers, "X-Auth-Token");
            if (string.IsNullOrEmpty(token) && allowCookie)
            {
                token = ExtractCookieValue(GetHeaderValue(headers, "Cookie"), "ss_auth");
            }
            if (string.IsNullOrEmpty(token)) return null;
            lock (AuthLock)
            {
                AuthSessionInfo info;
                if (ActiveSessions.TryGetValue(token, out info))
                {
                    if ((DateTime.UtcNow - info.LastSeenUtc).TotalHours > 24)
                    {
                        ActiveSessions.Remove(token);
                        return null;
                    }
                    info.LastSeenUtc = DateTime.UtcNow;
                    return info;
                }
            }
            return null;
        }

        private static void HandleAuthStatus(NetworkStream stream, Dictionary<string, string> headers)
        {
            // Strict: /api/auth/status considers session valid ONLY via explicit X-Auth-Token from this browser tab/session
            AuthSessionInfo sess = TryAuthenticateRequest(headers, false);
            Dictionary<string, object> auth;
            Dictionary<string, object> lic;
            lock (ConfigLock)
            {
                var cfg = LoadConfigDictLocked();
                bool modAuth, modLic;
                auth = EnsureAuthDictStructure(cfg, out modAuth);
                lic = EnsureLicenseDictStructure(cfg, out modLic);
                if (modAuth || modLic) SaveConfigDictLocked(cfg);
            }

            string activeSerId, activeSerHint;
            bool reqEveryLaunch;
            bool isLicensed = CheckMachineLicenseStatus(lic, out activeSerId, out activeSerHint, out reqEveryLaunch);
            if (!isLicensed) sess = null;

            string savedUser = "", savedPass = "", savedRole = "";
            bool hasSaved = isLicensed && DpapiTryLoadValidCredentials(auth, out savedUser, out savedPass, out savedRole, true);
            savedPass = null; // Never return plaintext password to client

            int lockoutRemaining = 0;
            lock (AuthLock)
            {
                if (LoginLockoutUntilUtc > DateTime.UtcNow)
                {
                    lockoutRemaining = (int)Math.Ceiling((LoginLockoutUntilUtc - DateTime.UtcNow).TotalSeconds);
                }
            }
            int serialLockoutRemaining = 0;
            lock (LicenseLock)
            {
                if (SerialLockoutUntilUtc > DateTime.UtcNow)
                {
                    serialLockoutRemaining = (int)Math.Ceiling((SerialLockoutUntilUtc - DateTime.UtcNow).TotalSeconds);
                }
            }

            var safeMeta = BuildSafeAuthMeta(auth);
            var payload = new Dictionary<string, object>
            {
                { "success", true },
                { "enforced", true },
                { "bootId", ServerBootId },
                { "appName", AppDisplayName },
                { "version", AppVersionStr },
                { "copyright", AppCopyrightStr },
                { "licensed", isLicensed },
                { "activeSerialId", isLicensed ? activeSerId : "" },
                { "activeSerialHint", isLicensed ? activeSerHint : "" },
                { "requireEveryLaunch", reqEveryLaunch },
                { "serialLockoutSeconds", serialLockoutRemaining },
                { "authenticated", sess != null },
                { "locked", sess == null },
                { "role", sess != null ? sess.Role : "" },
                { "username", sess != null ? sess.Username : "" },
                { "hasSavedCreds", hasSaved },
                { "savedUsername", hasSaved ? savedUser : "" },
                { "savedRoleHint", hasSaved ? savedRole : "" },
                { "lockoutSeconds", lockoutRemaining },
                { "profile", safeMeta["profile"] },
                { "staffProfile", safeMeta["staffProfile"] }
            };
            SendResponse(stream, "200 OK", "application/json; charset=utf-8", new JavaScriptSerializer().Serialize(payload));
        }

        private static void HandleAuthLogin(NetworkStream stream, string body)
        {
            JavaScriptSerializer jss = new JavaScriptSerializer();
            string licId, licHint;
            bool licReqEv;
            if (!IsMachineCurrentlyLicensed(out licId, out licHint, out licReqEv))
            {
                SendResponse(stream, "403 Forbidden", "application/json; charset=utf-8", jss.Serialize(new Dictionary<string, object>
                {
                    { "success", false },
                    { "licenseRequired", true },
                    { "error", "البرنامج غير مفعّل — يرجى إدخال سيريال التفعيل الصحيح أولاً" }
                }));
                return;
            }
            int lockRem = 0;
            lock (AuthLock)
            {
                if (LoginLockoutUntilUtc > DateTime.UtcNow)
                {
                    lockRem = (int)Math.Ceiling((LoginLockoutUntilUtc - DateTime.UtcNow).TotalSeconds);
                }
            }
            if (lockRem > 0)
            {
                SendResponse(stream, "429 Too Many Requests", "application/json; charset=utf-8", jss.Serialize(new Dictionary<string, object>
                {
                    { "success", false },
                    { "lockedOut", true },
                    { "retryAfterSec", lockRem },
                    { "error", "تم حظر محاولات الدخول مؤقتاً بسبب إدخال كلمة مرور خاطئة عدة مرات — انتظر " + lockRem + " ثانية" }
                }));
                return;
            }

            var req = jss.Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(body) ? "{}" : body);
            string username = req != null && req.ContainsKey("username") ? Convert.ToString(req["username"]).Trim() : "";
            string password = req != null && req.ContainsKey("password") ? Convert.ToString(req["password"]) : "";
            bool useSaved = req != null && req.ContainsKey("useSavedPassword") && req["useSavedPassword"] is bool && (bool)req["useSavedPassword"];
            bool rememberPass = req != null && req.ContainsKey("rememberPassword") && req["rememberPassword"] is bool && (bool)req["rememberPassword"];

            Dictionary<string, object> auth;
            lock (ConfigLock)
            {
                var cfg = LoadConfigDictLocked();
                bool mod;
                auth = EnsureAuthDictStructure(cfg, out mod);
                if (mod) SaveConfigDictLocked(cfg);
            }

            if (useSaved)
            {
                string su, sp, sr;
                if (DpapiTryLoadValidCredentials(auth, out su, out sp, out sr, true) &&
                    (string.IsNullOrEmpty(username) || string.Equals(username, su, StringComparison.OrdinalIgnoreCase)))
                {
                    username = su;
                    password = sp;
                }
                else
                {
                    SendResponse(stream, "401 Unauthorized", "application/json; charset=utf-8", jss.Serialize(new Dictionary<string, object>
                    {
                        { "success", false },
                        { "savedExpired", true },
                        { "error", "كلمة المرور المحفوظة لم تعد صالحة — اكتب كلمة المرور الحالية" }
                    }));
                    return;
                }
            }

            string matchedRole, canonUser;
            bool ok = VerifyCredentialsAgainstAuth(auth, username, password, out matchedRole, out canonUser);
            if (!ok)
            {
                int fails;
                int lockedFor = 0;
                lock (AuthLock)
                {
                    ConsecutiveFailedLogins++;
                    fails = ConsecutiveFailedLogins;
                    if (fails >= 5)
                    {
                        LoginLockoutUntilUtc = DateTime.UtcNow.AddSeconds(30);
                        lockedFor = 30;
                    }
                }
                Log("[AUTH_FAIL] Failed login attempt #" + fails + " for user=" + username);
                Thread.Sleep(Math.Min(1500, fails * 300));
                string errMsg = lockedFor > 0
                    ? "تم قفل الدخول لمدة 30 ثانية بعد 5 محاولات خاطئة متتالية"
                    : "اسم المستخدم أو كلمة المرور غير صحيحة (محاولة " + fails + " من 5)";
                SendResponse(stream, lockedFor > 0 ? "429 Too Many Requests" : "401 Unauthorized", "application/json; charset=utf-8", jss.Serialize(new Dictionary<string, object>
                {
                    { "success", false },
                    { "lockedOut", lockedFor > 0 },
                    { "retryAfterSec", lockedFor },
                    { "failedAttempts", fails },
                    { "error", errMsg }
                }));
                return;
            }

            string token = GenerateRandomHex(32);
            AuthSessionInfo sess = new AuthSessionInfo
            {
                Token = token,
                Role = matchedRole,
                Username = canonUser,
                CreatedAtUtc = DateTime.UtcNow,
                LastSeenUtc = DateTime.UtcNow
            };
            lock (AuthLock)
            {
                ConsecutiveFailedLogins = 0;
                LoginLockoutUntilUtc = DateTime.MinValue;
                ActiveSessions[token] = sess;
            }

            if (rememberPass)
            {
                DpapiSaveCredentials(canonUser, password, auth, matchedRole);
            }
            else
            {
                DpapiDeleteCredentials();
            }

            Log("[AUTH_OK] User=" + canonUser + " Role=" + matchedRole + " Remember=" + rememberPass);
            AddResponseHeader("Set-Cookie: ss_auth=" + token + "; Path=/; HttpOnly; SameSite=Strict");

            var safeMeta = BuildSafeAuthMeta(auth);
            SendResponse(stream, "200 OK", "application/json; charset=utf-8", jss.Serialize(new Dictionary<string, object>
            {
                { "success", true },
                { "token", token },
                { "bootId", ServerBootId },
                { "role", matchedRole },
                { "username", canonUser },
                { "hasSavedCreds", rememberPass },
                { "savedUsername", rememberPass ? canonUser : "" },
                { "profile", safeMeta["profile"] },
                { "staffProfile", safeMeta["staffProfile"] }
            }));
        }

        private static void HandleAuthLogout(NetworkStream stream, Dictionary<string, string> headers, string body)
        {
            string tok = GetHeaderValue(headers, "X-Auth-Token");
            if (string.IsNullOrEmpty(tok)) tok = ExtractCookieValue(GetHeaderValue(headers, "Cookie"), "ss_auth");
            if (!string.IsNullOrEmpty(tok))
            {
                lock (AuthLock) { ActiveSessions.Remove(tok); }
            }
            try
            {
                var req = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(body) ? "{}" : body);
                if (req != null && req.ContainsKey("forgetSaved") && req["forgetSaved"] is bool && (bool)req["forgetSaved"])
                {
                    DpapiDeleteCredentials();
                }
            }
            catch { }
            AddResponseHeader("Set-Cookie: ss_auth=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict");
            SendResponse(stream, "200 OK", "application/json; charset=utf-8", "{\"success\":true}");
        }

        private static void HandleAuthForgetSaved(NetworkStream stream)
        {
            DpapiDeleteCredentials();
            SendResponse(stream, "200 OK", "application/json; charset=utf-8", "{\"success\":true,\"hasSavedCreds\":false}");
        }

        private static void HandleAuthUpdate(NetworkStream stream, AuthSessionInfo sess, string body)
        {
            JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 10 * 1024 * 1024 };
            if (sess == null || sess.Role != "admin")
            {
                SendResponse(stream, "403 Forbidden", "application/json; charset=utf-8", jss.Serialize(new Dictionary<string, object>
                {
                    { "success", false },
                    { "error", "تغيير بيانات الدخول متاح لحساب الأدمن فقط" }
                }));
                return;
            }

            var req = jss.Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(body) ? "{}" : body);
            if (req == null) { SendJsonError(stream, "Invalid request"); return; }

            string currentAdminPass = req.ContainsKey("currentAdminPassword") ? Convert.ToString(req["currentAdminPassword"]) : "";
            string uUser = req.ContainsKey("unifiedUsername") ? Convert.ToString(req["unifiedUsername"]).Trim() : "";
            string uPass = req.ContainsKey("unifiedPassword") ? Convert.ToString(req["unifiedPassword"]) : "";
            string aUser = req.ContainsKey("adminUsername") ? Convert.ToString(req["adminUsername"]).Trim() : "";
            string aPass = req.ContainsKey("adminPassword") ? Convert.ToString(req["adminPassword"]) : "";

            bool changingCreds = !string.IsNullOrEmpty(uPass) || !string.IsNullOrEmpty(aPass) || !string.IsNullOrEmpty(uUser) || !string.IsNullOrEmpty(aUser);

            lock (ConfigLock)
            {
                var cfg = LoadConfigDictLocked();
                bool mod;
                var auth = EnsureAuthDictStructure(cfg, out mod);

                if (changingCreds)
                {
                    string aSalt = auth.ContainsKey("adminPassSalt") ? Convert.ToString(auth["adminPassSalt"]) : "";
                    string aHash = auth.ContainsKey("adminPassHash") ? Convert.ToString(auth["adminPassHash"]) : "";
                    int aIter = 100000;
                    if (auth.ContainsKey("adminPassIter")) int.TryParse(Convert.ToString(auth["adminPassIter"]), out aIter);
                    if (!VerifyPasswordHash(currentAdminPass, aSalt, aHash, aIter))
                    {
                        SendResponse(stream, "403 Forbidden", "application/json; charset=utf-8", jss.Serialize(new Dictionary<string, object>
                        {
                            { "success", false },
                            { "error", "كلمة مرور الأدمن الحالية مطلوبة وصحيحة لتغيير كلمات المرور أو أسماء المستخدمين" }
                        }));
                        return;
                    }
                }

                if ((!string.IsNullOrEmpty(uPass) && uPass.Length < 4) || (!string.IsNullOrEmpty(aPass) && aPass.Length < 4))
                {
                    SendJsonError(stream, "كلمة المرور يجب أن لا تقل عن 4 أحرف/أرقام لحمايتك");
                    return;
                }

                if (!string.IsNullOrEmpty(uUser)) auth["unifiedUsername"] = uUser;
                if (!string.IsNullOrEmpty(aUser)) auth["adminUsername"] = aUser;
                if (!string.IsNullOrEmpty(uPass))
                {
                    string s, h; int it;
                    CreatePasswordHash(uPass, out s, out h, out it);
                    auth["unifiedPassSalt"] = s;
                    auth["unifiedPassHash"] = h;
                    auth["unifiedPassIter"] = it;
                }
                if (!string.IsNullOrEmpty(aPass))
                {
                    string s, h; int it;
                    CreatePasswordHash(aPass, out s, out h, out it);
                    auth["adminPassSalt"] = s;
                    auth["adminPassHash"] = h;
                    auth["adminPassIter"] = it;
                }

                if (req.ContainsKey("profile") && req["profile"] is Dictionary<string, object>)
                {
                    auth["profile"] = req["profile"];
                }
                if (req.ContainsKey("staffProfile") && req["staffProfile"] is Dictionary<string, object>)
                {
                    auth["staffProfile"] = req["staffProfile"];
                }
                auth["enabled"] = true;
                auth["version"] = 2;
                auth.Remove("unifiedPassword");
                auth.Remove("adminPassword");
                cfg["auth"] = auth;
                SaveConfigDictLocked(cfg);

                if (changingCreds)
                {
                    // Revalidate local DPAPI file and clean if stale; if admin changed own password & previously saved it, refresh DPAPI cleanly
                    string su, sp, sr;
                    DpapiTryLoadValidCredentials(auth, out su, out sp, out sr);
                    if (!string.IsNullOrEmpty(aUser)) sess.Username = Convert.ToString(auth["adminUsername"]);
                }

                Log("[AUTH_UPDATE] Admin updated auth/profile settings. CredsChanged=" + changingCreds);
                SendResponse(stream, "200 OK", "application/json; charset=utf-8", jss.Serialize(new Dictionary<string, object>
                {
                    { "success", true },
                    { "auth", BuildSafeAuthMeta(auth) },
                    { "username", sess.Username }
                }));
            }
        }

        private static void HandleAuthUpdateProfile(NetworkStream stream, AuthSessionInfo sess, string body)
        {
            JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 5 * 1024 * 1024 };
            var req = jss.Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(body) ? "{}" : body);
            if (req == null) { SendJsonError(stream, "Invalid request"); return; }

            lock (ConfigLock)
            {
                var cfg = LoadConfigDictLocked();
                bool mod;
                var auth = EnsureAuthDictStructure(cfg, out mod);

                if (sess.Role == "admin" && req.ContainsKey("profile") && req["profile"] is Dictionary<string, object>)
                {
                    auth["profile"] = req["profile"];
                }
                if (req.ContainsKey("staffProfile") && req["staffProfile"] is Dictionary<string, object>)
                {
                    auth["staffProfile"] = req["staffProfile"];
                }
                cfg["auth"] = auth;
                SaveConfigDictLocked(cfg);

                SendResponse(stream, "200 OK", "application/json; charset=utf-8", jss.Serialize(new Dictionary<string, object>
                {
                    { "success", true },
                    { "auth", BuildSafeAuthMeta(auth) }
                }));
            }
        }

        private static void RouteRequest(NetworkStream stream, string method, string path, string queryStr, Dictionary<string, string> headers, string body)
        {
            string rejectReason;
            if (!IsLoopbackOriginAllowed(headers, out rejectReason))
            {
                SendResponse(stream, "403 Forbidden", "application/json; charset=utf-8", "{\"success\":false,\"error\":\"Origin rejected\"}");
                return;
            }

            if (method == "OPTIONS")
            {
                SendResponse(stream, "200 OK", "text/plain", "");
                return;
            }

            if (path == "/api/ping")
            {
                SendResponse(stream, "200 OK", "application/json; charset=utf-8", "{\"alive\":true}");
                return;
            }

            if (path == "/api/exit")
            {
                Log("[EXIT] Application window closed by user. Clean shutdown initiated.");
                SendResponse(stream, "200 OK", "application/json; charset=utf-8", "{\"exiting\":true}");
                new Thread(new ThreadStart(delegate {
                    Thread.Sleep(500);
                    lock (DbLock)
                    {
                        IsRunning = false;
                    }
                    FlushLogQueue();
                    try { Listener.Stop(); } catch { }
                    Environment.Exit(0);
                })).Start();
                return;
            }

            if (path == "/api/net-check")
            {
                bool isOnline = CheckInternetConnection();
                SendResponse(stream, "200 OK", "application/json; charset=utf-8", isOnline ? "{\"online\":true}" : "{\"online\":false}");
                return;
            }

            if (path == "/api/license/status" && method == "GET")
            {
                HandleLicenseStatus(stream);
                return;
            }

            if (path == "/api/license/activate" && method == "POST")
            {
                HandleLicenseActivate(stream, body);
                return;
            }

            if (path == "/api/license/deactivate" && method == "POST")
            {
                HandleLicenseDeactivate(stream);
                return;
            }

            if (path == "/api/auth/status" && method == "GET")
            {
                HandleAuthStatus(stream, headers);
                return;
            }

            if (path == "/api/auth/login" && method == "POST")
            {
                HandleAuthLogin(stream, body);
                return;
            }

            if (path == "/api/auth/logout" && method == "POST")
            {
                HandleAuthLogout(stream, headers, body);
                return;
            }

            if (path == "/api/auth/forget-saved" && method == "POST")
            {
                HandleAuthForgetSaved(stream);
                return;
            }

            if (path == "/" || path == "/index.html" || path == "/Smart_Shipping_App_Win11.html")
            {
                string htmlFile = Path.Combine(AppDir, "Smart_Shipping_App_Win11.html");
                if (File.Exists(htmlFile))
                {
                    SendRawResponse(stream, "200 OK", "text/html; charset=utf-8", File.ReadAllBytes(htmlFile));
                }
                else
                {
                    SendResponse(stream, "404 Not Found", "text/plain; charset=utf-8", "Smart_Shipping_App_Win11.html not found");
                }
                return;
            }

            if (path == "/xlsx.full.min.js")
            {
                string jsFile = Path.Combine(AppDir, "xlsx.full.min.js");
                if (File.Exists(jsFile))
                {
                    SendRawResponse(stream, "200 OK", "application/javascript; charset=utf-8", File.ReadAllBytes(jsFile));
                }
                else
                {
                    SendResponse(stream, "404 Not Found", "text/plain", "Not found");
                }
                return;
            }

            if (path == "/favicon.ico" || path == "/app_icon.ico")
            {
                string icoFile = Path.Combine(AppDir, "app_icon.ico");
                if (File.Exists(icoFile))
                {
                    SendRawResponse(stream, "200 OK", "image/x-icon", File.ReadAllBytes(icoFile));
                }
                else
                {
                    SendResponse(stream, "404 Not Found", "text/plain", "Not found");
                }
                return;
            }

            if (path == "/app_icon.png")
            {
                string pngFile = Path.Combine(AppDir, "app_icon.png");
                if (File.Exists(pngFile))
                {
                    SendRawResponse(stream, "200 OK", "image/png", File.ReadAllBytes(pngFile));
                }
                else
                {
                    SendResponse(stream, "404 Not Found", "text/plain", "Not found");
                }
                return;
            }

            // ================= MANDATORY LICENSE + AUTHENTICATION GATE FOR ALL PROTECTED DATA & API ROUTES =================
            string activeLicId, activeLicHint;
            bool activeLicReqEv;
            if (!IsMachineCurrentlyLicensed(out activeLicId, out activeLicHint, out activeLicReqEv))
            {
                SendResponse(stream, "403 Forbidden", "application/json; charset=utf-8", "{\"success\":false,\"licenseRequired\":true,\"error\":\"البرنامج غير مفعّل — يرجى إدخال سيريال التفعيل أولاً\"}");
                return;
            }

            bool allowCookieAuth = path.StartsWith("/receipts/") || path == "/api/database";
            AuthSessionInfo authSession = TryAuthenticateRequest(headers, allowCookieAuth);
            if (authSession == null)
            {
                SendResponse(stream, "401 Unauthorized", "application/json; charset=utf-8", "{\"success\":false,\"authRequired\":true,\"error\":\"غير مصرح — يرجى تسجيل الدخول أولاً\"}");
                return;
            }

            if (path == "/api/license/list" && method == "GET")
            {
                HandleLicenseList(stream, authSession);
                return;
            }

            if (path == "/api/license/manage" && method == "POST")
            {
                HandleLicenseManage(stream, authSession, body);
                return;
            }

            if (path == "/api/auth/update" && method == "POST")
            {
                HandleAuthUpdate(stream, authSession, body);
                return;
            }

            if (path == "/api/auth/update-profile" && method == "POST")
            {
                HandleAuthUpdateProfile(stream, authSession, body);
                return;
            }

            if (path == "/api/config")
            {
                JavaScriptSerializer cfgJss = new JavaScriptSerializer { MaxJsonLength = 20 * 1024 * 1024 };
                if (method == "GET")
                {
                    lock (ConfigLock)
                    {
                        var cfg = LoadConfigDictLocked();
                        bool mod;
                        var auth = EnsureAuthDictStructure(cfg, out mod);
                        if (mod) SaveConfigDictLocked(cfg);

                        var clientCfg = new Dictionary<string, object>();
                        foreach (var kv in cfg)
                        {
                            if (kv.Key == "auth" || kv.Key == "turboPassword" || kv.Key == "license") continue;
                            clientCfg[kv.Key] = kv.Value;
                        }
                        clientCfg["auth"] = BuildSafeAuthMeta(auth);
                        bool modLicCfg;
                        var licCfg = EnsureLicenseDictStructure(cfg, out modLicCfg);
                        var licSlots = GetLicenseSlotList(licCfg);
                        int licEnabledCnt = 0;
                        foreach (var ls in licSlots) { if (!ls.ContainsKey("enabled") || !(ls["enabled"] is bool) || (bool)ls["enabled"]) licEnabledCnt++; }
                        clientCfg["licenseMeta"] = new Dictionary<string, object>
                        {
                            { "activeSerialId", activeLicId },
                            { "activeSerialHint", activeLicHint },
                            { "requireEveryLaunch", activeLicReqEv },
                            { "totalCount", licSlots.Count },
                            { "enabledCount", licEnabledCnt }
                        };
                        string tp = cfg.ContainsKey("turboPassword") ? Convert.ToString(cfg["turboPassword"]) : "";
                        clientCfg["hasTurboPassword"] = !string.IsNullOrEmpty(tp);
                        clientCfg["turboPassword"] = "";
                        SendResponse(stream, "200 OK", "application/json; charset=utf-8", cfgJss.Serialize(clientCfg));
                    }
                    return;
                }
                else if (method == "POST")
                {
                    try
                    {
                        var incoming = cfgJss.Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(body) ? "{}" : body);
                        if (incoming == null) { SendJsonError(stream, "Invalid config"); return; }

                        lock (ConfigLock)
                        {
                            var existing = LoadConfigDictLocked();
                            bool modAuthCfg, modLicCfg2;
                            var existingAuth = EnsureAuthDictStructure(existing, out modAuthCfg);
                            var existingLic = EnsureLicenseDictStructure(existing, out modLicCfg2);

                            foreach (var kv in incoming)
                            {
                                // Never overwrite server auth/license hashes or security toggles via generic /api/config
                                if (kv.Key == "auth" || kv.Key == "hasTurboPassword" || kv.Key == "license" || kv.Key == "licenseMeta") continue;
                                if (kv.Key == "turboPassword")
                                {
                                    string np = Convert.ToString(kv.Value);
                                    if (!string.IsNullOrEmpty(np)) existing["turboPassword"] = np;
                                    continue;
                                }
                                existing[kv.Key] = kv.Value;
                            }
                            existing["auth"] = existingAuth;
                            existing["license"] = existingLic;
                            SaveConfigDictLocked(existing);
                        }
                        RefreshTurboConfigCache();
                        SendResponse(stream, "200 OK", "application/json; charset=utf-8", "{\"success\":true}");
                    }
                    catch (Exception ex)
                    {
                        SendJsonError(stream, ex.Message);
                    }
                    return;
                }
            }

            if (path == "/api/regions" && method == "GET")
            {
                string regFile = Path.Combine(AppDir, "turbo_regions_api.json");
                if (File.Exists(regFile))
                {
                    SendRawResponse(stream, "200 OK", "application/json; charset=utf-8", File.ReadAllBytes(regFile));
                }
                else
                {
                    SendResponse(stream, "200 OK", "application/json; charset=utf-8", "{}");
                }
                return;
            }

            if (path == "/api/sync-regions" && method == "POST")
            {
                HandleSyncRegions(stream, body);
                return;
            }

            if (path == "/api/add-order" && method == "POST")
            {
                HandleAddOrder(stream, body);
                return;
            }

            if (path == "/api/warm-turbo" && method == "POST")
            {
                HandleWarmTurbo(stream, queryStr, body);
                return;
            }

            if (path == "/api/add-orders-stream" && method == "POST")
            {
                HandleAddOrdersStream(stream, body);
                return;
            }

            if (path == "/api/abort-batch" && method == "POST")
            {
                HandleAbortBatch(stream, body);
                return;
            }

            if (path == "/api/database")
            {
                string dbFile = Path.Combine(AppDir, "smart_shipping_db.json");
                string bakFile = Path.Combine(AppDir, "smart_shipping_db.bak.json");
                string tmpFile = Path.Combine(AppDir, "smart_shipping_db.tmp.json");
                if (method == "GET")
                {
                    lock (DbLock)
                    {
                        if (File.Exists(dbFile) && new FileInfo(dbFile).Length > 2)
                        {
                            SendRawResponse(stream, "200 OK", "application/json; charset=utf-8", File.ReadAllBytes(dbFile));
                            return;
                        }
                        if (File.Exists(bakFile) && new FileInfo(bakFile).Length > 2)
                        {
                            SendRawResponse(stream, "200 OK", "application/json; charset=utf-8", File.ReadAllBytes(bakFile));
                            return;
                        }
                        SendResponse(stream, "200 OK", "application/json; charset=utf-8", "{}");
                        return;
                    }
                }
                else if (method == "POST")
                {
                    try
                    {
                        string trimmedDb = (body ?? "").Trim();
                        if (!trimmedDb.StartsWith("{") || !trimmedDb.EndsWith("}"))
                        {
                            SendJsonError(stream, "Invalid JSON payload");
                            return;
                        }
                        lock (DbLock)
                        {
                            File.WriteAllText(tmpFile, trimmedDb, Utf8NoBom);
                            bool needBak = !File.Exists(bakFile) || (DateTime.UtcNow - LastDbBackupUtc).TotalSeconds >= 60;
                            if (needBak && File.Exists(dbFile) && new FileInfo(dbFile).Length > 10)
                            {
                                try
                                {
                                    File.Replace(tmpFile, dbFile, bakFile, true);
                                    LastDbBackupUtc = DateTime.UtcNow;
                                }
                                catch
                                {
                                    try { File.Copy(dbFile, bakFile, true); LastDbBackupUtc = DateTime.UtcNow; } catch { }
                                    File.Copy(tmpFile, dbFile, true);
                                    try { File.Delete(tmpFile); } catch { }
                                }
                            }
                            else if (File.Exists(dbFile))
                            {
                                try
                                {
                                    File.Replace(tmpFile, dbFile, null, true);
                                }
                                catch
                                {
                                    File.Copy(tmpFile, dbFile, true);
                                    try { File.Delete(tmpFile); } catch { }
                                }
                            }
                            else
                            {
                                File.Move(tmpFile, dbFile);
                            }
                        }
                        SendResponse(stream, "200 OK", "application/json; charset=utf-8", "{\"success\":true}");
                    }
                    catch (Exception ex)
                    {
                        Log("[DB_SAVE_ERR] " + ex.Message);
                        SendJsonError(stream, ex.Message);
                    }
                    return;
                }
            }

            if (path == "/api/save-receipt" && method == "POST")
            {
                try
                {
                    JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 50 * 1024 * 1024 };
                    var reqDict = jss.Deserialize<Dictionary<string, object>>(body);
                    string rawId = reqDict != null && reqDict.ContainsKey("id") ? Convert.ToString(reqDict["id"]) : Guid.NewGuid().ToString("N");
                    string base64 = reqDict != null && reqDict.ContainsKey("imageBase64") ? Convert.ToString(reqDict["imageBase64"]) : "";
                    if (string.IsNullOrEmpty(base64))
                    {
                        SendJsonError(stream, "No image data");
                        return;
                    }
                    StringBuilder safeIdSb = new StringBuilder();
                    foreach (char c in rawId)
                    {
                        if (char.IsLetterOrDigit(c) || c == '_' || c == '-') safeIdSb.Append(c);
                    }
                    string safeId = safeIdSb.Length > 0 ? safeIdSb.ToString() : Guid.NewGuid().ToString("N");
                    string ext = ".jpg";
                    if (base64.StartsWith("data:image/png", StringComparison.OrdinalIgnoreCase)) ext = ".png";
                    else if (base64.StartsWith("data:image/webp", StringComparison.OrdinalIgnoreCase)) ext = ".webp";

                    int commaIdx = base64.IndexOf(',');
                    if (commaIdx >= 0) base64 = base64.Substring(commaIdx + 1);
                    byte[] imgBytes = Convert.FromBase64String(base64);

                    string receiptsDir = Path.Combine(AppDir, "receipts");
                    if (!Directory.Exists(receiptsDir)) Directory.CreateDirectory(receiptsDir);
                    string fileName = "rcpt_" + safeId + ext;
                    File.WriteAllBytes(Path.Combine(receiptsDir, fileName), imgBytes);
                    SendResponse(stream, "200 OK", "application/json; charset=utf-8", "{\"success\":true,\"url\":\"/receipts/" + fileName + "\"}");
                }
                catch (Exception ex)
                {
                    SendJsonError(stream, ex.Message);
                }
                return;
            }

            if (path.StartsWith("/receipts/") && method == "GET")
            {
                string fileName = Path.GetFileName(Uri.UnescapeDataString(path.Substring(10)));
                string filePath = Path.Combine(AppDir, "receipts", fileName);
                if (!string.IsNullOrEmpty(fileName) && File.Exists(filePath))
                {
                    string mime = "image/jpeg";
                    if (fileName.EndsWith(".png", StringComparison.OrdinalIgnoreCase)) mime = "image/png";
                    else if (fileName.EndsWith(".webp", StringComparison.OrdinalIgnoreCase)) mime = "image/webp";
                    SendRawResponse(stream, "200 OK", mime, File.ReadAllBytes(filePath));
                }
                else
                {
                    SendResponse(stream, "404 Not Found", "text/plain", "Receipt not found");
                }
                return;
            }

            if (path == "/api/ocr-receipt" && method == "POST")
            {
                HandleOcrReceipt(stream, body);
                return;
            }

            if (path == "/api/turbo-portal/login" && method == "POST")
            {
                HandleTurboPortalLogin(stream, body);
                return;
            }

            if (path == "/api/turbo-portal/missions" && method == "POST")
            {
                HandleTurboPortalMissions(stream, body);
                return;
            }

            if (path == "/api/turbo-portal/mission-details" && method == "POST")
            {
                HandleTurboPortalMissionDetails(stream, body);
                return;
            }

            if (path == "/api/turbo-portal/mission-details-stream" && method == "POST")
            {
                HandleTurboPortalMissionDetailsStream(stream, body);
                return;
            }

            if (path == "/api/turbo-portal/courier-shipments" && method == "POST")
            {
                HandleTurboPortalCourierShipments(stream, body);
                return;
            }

            if (path == "/api/turbo-portal/status-shipments" && method == "POST")
            {
                HandleTurboPortalStatusShipments(stream, body);
                return;
            }

            SendResponse(stream, "404 Not Found", "application/json; charset=utf-8", "{\"success\":false,\"error\":\"Not Found\"}");
        }

        private static bool CheckInternetConnection()
        {
            try
            {
                IPHostEntry entry = Dns.GetHostEntry("platform.turbo.info");
                return entry != null && entry.AddressList != null && entry.AddressList.Length > 0;
            }
            catch
            {
                return false;
            }
        }

        private static void HandleSyncRegions(NetworkStream stream, string body)
        {
            try
            {
                JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 50 * 1024 * 1024 };
                var reqDict = jss.Deserialize<Dictionary<string, object>>(body);
                string apiKey = reqDict != null && reqDict.ContainsKey("authentication_key") ? Convert.ToString(reqDict["authentication_key"]) : "";
                if (string.IsNullOrEmpty(apiKey) && reqDict != null && reqDict.ContainsKey("private_key"))
                {
                    apiKey = Convert.ToString(reqDict["private_key"]);
                }
                string clientCode = reqDict != null && reqDict.ContainsKey("main_client_code") ? Convert.ToString(reqDict["main_client_code"]).Trim() : "";

                string baseUrl = reqDict != null && reqDict.ContainsKey("baseUrl") ? Convert.ToString(reqDict["baseUrl"]) : "https://platform.turbo.info";
                if (string.IsNullOrEmpty(baseUrl)) baseUrl = "https://platform.turbo.info";
                baseUrl = baseUrl.TrimEnd('/');

                if (string.IsNullOrEmpty(apiKey) || string.IsNullOrEmpty(clientCode) || clientCode == "0")
                {
                    lock (ConfigLock)
                    {
                        var diskCfg = LoadConfigDictLocked();
                        if (string.IsNullOrEmpty(apiKey) && diskCfg.ContainsKey("apiKey")) apiKey = Convert.ToString(diskCfg["apiKey"]);
                        if ((string.IsNullOrEmpty(clientCode) || clientCode == "0") && diskCfg.ContainsKey("mainClientCode"))
                        {
                            string dc = Convert.ToString(diskCfg["mainClientCode"]).Trim();
                            if (!string.IsNullOrEmpty(dc)) clientCode = dc;
                        }
                    }
                }
                if (string.IsNullOrEmpty(apiKey))
                {
                    SendJsonError(stream, "مفتاح الـ API غير موجود");
                    return;
                }

                string govUrl = string.Format("{0}/external-api/get-government?authentication_key={1}&private_key={1}&main_client_code={2}",
                    baseUrl, Uri.EscapeDataString(apiKey), Uri.EscapeDataString(clientCode));
                string govJson = HttpGetString(govUrl);
                var govResp = jss.Deserialize<Dictionary<string, object>>(govUrl != null ? govJson : "{}");

                ArrayList govFeed = null;
                if (govResp != null && govResp.ContainsKey("feed") && govResp["feed"] is ArrayList)
                {
                    govFeed = (ArrayList)govResp["feed"];
                }

                if (govFeed == null || govFeed.Count == 0)
                {
                    SendJsonError(stream, "لم يتم استلام قائمة المحافظات من API شركة الشحن");
                    return;
                }

                var fullRegions = new Dictionary<string, object>();
                int totalAreas = 0;

                foreach (object item in govFeed)
                {
                    var gObj = item as Dictionary<string, object>;
                    if (gObj == null) continue;
                    int govId = Convert.ToInt32(gObj["id"]);
                    string govName = Convert.ToString(gObj["name"]).Trim();

                    string areaUrl = string.Format("{0}/external-api/get-area/{1}?authentication_key={2}&private_key={2}&main_client_code={3}",
                        baseUrl, govId, Uri.EscapeDataString(apiKey), Uri.EscapeDataString(clientCode));
                    string areaJson = HttpGetString(areaUrl);
                    var areaResp = jss.Deserialize<Dictionary<string, object>>(areaJson);

                    var areaList = new List<Dictionary<string, object>>();
                    if (areaResp != null && areaResp.ContainsKey("feed") && areaResp["feed"] is ArrayList)
                    {
                        foreach (object aItem in (ArrayList)areaResp["feed"])
                        {
                            var aObj = aItem as Dictionary<string, object>;
                            if (aObj == null) continue;
                            string aName = Convert.ToString(aObj["name"]).Trim();
                            if (string.IsNullOrEmpty(aName) || aName == "nan") continue;
                            areaList.Add(new Dictionary<string, object>
                            {
                                { "id", Convert.ToInt32(aObj["id"]) },
                                { "name", aName },
                                { "status", aObj.ContainsKey("covering_status") ? Convert.ToString(aObj["covering_status"]) : "مغطاة" }
                            });
                            totalAreas++;
                        }
                    }

                    fullRegions[govName] = new Dictionary<string, object>
                    {
                        { "id", govId },
                        { "areas", areaList }
                    };
                }

                string serializedRegions = jss.Serialize(fullRegions);
                string regFile = Path.Combine(AppDir, "turbo_regions_api.json");
                File.WriteAllText(regFile, serializedRegions, Utf8NoBom);

                var resultObj = new Dictionary<string, object>
                {
                    { "success", true },
                    { "govCount", fullRegions.Count },
                    { "areaCount", totalAreas },
                    { "regions", fullRegions }
                };

                SendResponse(stream, "200 OK", "application/json; charset=utf-8", jss.Serialize(resultObj));
            }
            catch (Exception ex)
            {
                SendJsonError(stream, ex.Message);
            }
        }

        private static TurboCallResult SendOrderToTurboCore(string body, string logTag)
        {
            TurboCallResult result = new TurboCallResult();
            Stopwatch sw = Stopwatch.StartNew();
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(TurboAddOrderUrl);
                req.Proxy = null;
                req.KeepAlive = true;
                req.ConnectionGroupName = "turbo_pool";
                req.ProtocolVersion = HttpVersion.Version11;
                req.AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate;
                req.ServicePoint.Expect100Continue = false;
                req.ServicePoint.UseNagleAlgorithm = false;
                req.Method = "POST";
                req.ContentType = "application/json; charset=utf-8";
                req.Accept = "application/json";
                req.UserAgent = "SmartShippingDesktopPro/3.3";
                req.Timeout = 20000;
                req.ReadWriteTimeout = 20000;

                byte[] postBytes = Utf8NoBom.GetBytes(body ?? "");
                req.ContentLength = postBytes.Length;
                using (Stream reqStream = req.GetRequestStream())
                {
                    reqStream.Write(postBytes, 0, postBytes.Length);
                }

                try
                {
                    using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                    using (StreamReader sr = new StreamReader(resp.GetResponseStream(), Utf8NoBom))
                    {
                        string respBody = sr.ReadToEnd() ?? "";
                        sw.Stop();
                        result.HttpStatus = (int)resp.StatusCode;
                        result.ResponseJson = respBody;
                        result.ElapsedMs = sw.ElapsedMilliseconds;
                        Log("[" + logTag + "] HTTP " + result.HttpStatus + " in " + result.ElapsedMs + "ms");
                        return result;
                    }
                }
                catch (WebException wex)
                {
                    sw.Stop();
                    result.ElapsedMs = sw.ElapsedMilliseconds;
                    if (wex.Response != null)
                    {
                        int upstreamStatus = 0;
                        HttpWebResponse httpResp = wex.Response as HttpWebResponse;
                        if (httpResp != null) upstreamStatus = (int)httpResp.StatusCode;
                        Log("[" + logTag + "] Upstream HTTP " + upstreamStatus + " in " + result.ElapsedMs + "ms");

                        string errBody;
                        using (wex.Response)
                        using (StreamReader sr = new StreamReader(wex.Response.GetResponseStream(), Utf8NoBom))
                        {
                            errBody = sr.ReadToEnd() ?? "";
                        }

                        string trimmed = errBody.Trim();
                        string payload;
                        if (trimmed.StartsWith("{") && trimmed.EndsWith("}") && trimmed.Length > 2)
                        {
                            payload = "{\"upstream_status\":" + upstreamStatus + "," + trimmed.Substring(1);
                        }
                        else
                        {
                            string reason = httpResp != null ? httpResp.StatusDescription : wex.Message;
                            payload = new JavaScriptSerializer().Serialize(new Dictionary<string, object>
                            {
                                { "success", false },
                                { "upstream_status", upstreamStatus },
                                { "error_msg", string.IsNullOrEmpty(reason) ? "Upstream error" : reason }
                            });
                        }
                        result.HttpStatus = upstreamStatus;
                        result.Transient = (upstreamStatus == 429 || upstreamStatus == 502 || upstreamStatus == 503 || upstreamStatus == 504 || upstreamStatus >= 500);
                        result.ResponseJson = payload;
                        return result;
                    }

                    bool isTimeout = (wex.Status == WebExceptionStatus.Timeout);
                    Log("[" + logTag + "] WebException (" + wex.Status + ") in " + result.ElapsedMs + "ms: " + wex.Message);
                    result.HttpStatus = 0;
                    result.NetworkError = true;
                    result.TimedOut = isTimeout;
                    result.Transient = !isTimeout;
                    result.ResponseJson = new JavaScriptSerializer().Serialize(new Dictionary<string, object>
                    {
                        { "success", false },
                        { "network", true },
                        { "timeout", isTimeout },
                        { "error_msg", wex.Message }
                    });
                    return result;
                }
            }
            catch (WebException wex2)
            {
                sw.Stop();
                result.ElapsedMs = sw.ElapsedMilliseconds;
                Log("[" + logTag + "] Connect WebException in " + result.ElapsedMs + "ms: " + wex2.Message);
                result.NetworkError = true;
                result.Transient = true;
                result.ResponseJson = new JavaScriptSerializer().Serialize(new Dictionary<string, object>
                {
                    { "success", false },
                    { "network", true },
                    { "timeout", false },
                    { "error_msg", wex2.Message }
                });
                return result;
            }
            catch (Exception ex)
            {
                sw.Stop();
                result.ElapsedMs = sw.ElapsedMilliseconds;
                Log("[" + logTag + "] Exception in " + result.ElapsedMs + "ms: " + ex.Message);
                result.ResponseJson = new JavaScriptSerializer().Serialize(new Dictionary<string, object>
                {
                    { "success", false },
                    { "error_msg", ex.Message }
                });
                return result;
            }
        }

        private static void HandleAddOrder(NetworkStream stream, string body)
        {
            TurboCallResult res = SendOrderToTurboCore(body, "ADD_ORDER");
            SendResponse(stream, "200 OK", "application/json; charset=utf-8", res.ResponseJson ?? "{\"success\":false,\"error_msg\":\"Empty response\"}");
        }

        private static void HandleWarmTurbo(NetworkStream stream, string queryStr, string body)
        {
            int count = 12;
            try
            {
                if (!string.IsNullOrEmpty(queryStr) && queryStr.Contains("count="))
                {
                    foreach (string part in queryStr.Split('&'))
                    {
                        if (part.StartsWith("count=", StringComparison.OrdinalIgnoreCase))
                        {
                            int.TryParse(part.Substring(6), out count);
                        }
                    }
                }
                else if (!string.IsNullOrEmpty(body) && body.Trim().StartsWith("{"))
                {
                    var d = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(body);
                    if (d != null && d.ContainsKey("count")) int.TryParse(Convert.ToString(d["count"]), out count);
                }
            }
            catch { }
            if (count < 1) count = 1;
            if (count > 24) count = 24;
            long ms = WarmTurboConnections(count);
            string json = "{\"success\":true,\"warmed\":" + count + ",\"ms\":" + ms + "}";
            SendResponse(stream, "200 OK", "application/json; charset=utf-8", json);
        }

        private static void HandleAbortBatch(NetworkStream stream, string body)
        {
            try
            {
                JavaScriptSerializer jss = new JavaScriptSerializer();
                var req = jss.Deserialize<Dictionary<string, object>>(body ?? "{}");
                string batchId = req != null && req.ContainsKey("batchId") ? Convert.ToString(req["batchId"]) : "";
                bool found = false;
                if (!string.IsNullOrEmpty(batchId))
                {
                    lock (BatchLock)
                    {
                        BatchState st;
                        if (ActiveBatches.TryGetValue(batchId, out st))
                        {
                            st.Cancelled = true;
                            found = true;
                        }
                    }
                }
                SendResponse(stream, "200 OK", "application/json; charset=utf-8", "{\"success\":true,\"found\":" + (found ? "true" : "false") + "}");
            }
            catch (Exception ex)
            {
                SendJsonError(stream, ex.Message);
            }
        }

        private static void WriteHttpChunk(NetworkStream stream, byte[] payloadBytes)
        {
            if (payloadBytes == null || payloadBytes.Length == 0) return;
            byte[] head = Encoding.ASCII.GetBytes(payloadBytes.Length.ToString("x") + "\r\n");
            byte[] tail = new byte[] { 13, 10 };
            byte[] packet = new byte[head.Length + payloadBytes.Length + 2];
            Buffer.BlockCopy(head, 0, packet, 0, head.Length);
            Buffer.BlockCopy(payloadBytes, 0, packet, head.Length, payloadBytes.Length);
            Buffer.BlockCopy(tail, 0, packet, head.Length + payloadBytes.Length, 2);
            stream.Write(packet, 0, packet.Length);
            stream.Flush();
        }

        private static void HandleAddOrdersStream(NetworkStream stream, string body)
        {
            string batchId = "";
            BatchState batchState = new BatchState();
            try
            {
                JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 50 * 1024 * 1024 };
                var reqDict = jss.Deserialize<Dictionary<string, object>>(body ?? "{}");
                batchId = reqDict != null && reqDict.ContainsKey("batchId") ? Convert.ToString(reqDict["batchId"]) : "";
                if (string.IsNullOrEmpty(batchId)) batchId = Guid.NewGuid().ToString("N");

                int concurrency = 12;
                if (reqDict != null && reqDict.ContainsKey("concurrency"))
                {
                    int.TryParse(Convert.ToString(reqDict["concurrency"]), out concurrency);
                }
                if (concurrency < 1) concurrency = 1;
                if (concurrency > 24) concurrency = 24;

                int maxAttempts = 3;
                if (reqDict != null && reqDict.ContainsKey("maxAttempts"))
                {
                    int.TryParse(Convert.ToString(reqDict["maxAttempts"]), out maxAttempts);
                }
                if (maxAttempts < 1) maxAttempts = 1;
                if (maxAttempts > 5) maxAttempts = 5;

                IList rawOrders = (reqDict != null && reqDict.ContainsKey("orders")) ? (reqDict["orders"] as IList) : null;
                List<KeyValuePair<string, string>> orderItems = new List<KeyValuePair<string, string>>();
                if (rawOrders != null)
                {
                    foreach (object itemObj in rawOrders)
                    {
                        Dictionary<string, object> item = itemObj as Dictionary<string, object>;
                        if (item == null) continue;
                        object rkObj = item.ContainsKey("rowKey") ? item["rowKey"] : "";
                        string rowKeyJson = jss.Serialize(rkObj);
                        string payloadJson = item.ContainsKey("payloadJson") ? Convert.ToString(item["payloadJson"]) : "";
                        if (string.IsNullOrEmpty(payloadJson) && item.ContainsKey("payload"))
                        {
                            payloadJson = jss.Serialize(item["payload"]);
                        }
                        if (!string.IsNullOrEmpty(payloadJson))
                        {
                            orderItems.Add(new KeyValuePair<string, string>(rowKeyJson, payloadJson));
                        }
                    }
                }

                try
                {
                    ServicePoint sp = ServicePointManager.FindServicePoint(new Uri(TurboAddOrderUrl));
                    if (sp.ConnectionLimit < 128) sp.ConnectionLimit = 128;
                }
                catch { }

                lock (BatchLock)
                {
                    ActiveBatches[batchId] = batchState;
                }

                try { stream.WriteTimeout = 120000; } catch { }

                StringBuilder hdr = new StringBuilder();
                hdr.Append("HTTP/1.1 200 OK\r\n");
                hdr.Append("Content-Type: application/x-ndjson; charset=utf-8\r\n");
                hdr.Append("Transfer-Encoding: chunked\r\n");
                AppendSecurityAndCorsHeaders(hdr);
                hdr.Append("Cache-Control: no-cache, no-store, must-revalidate\r\n");
                hdr.Append("Connection: close\r\n\r\n");
                byte[] hdrBytes = Encoding.ASCII.GetBytes(hdr.ToString());
                stream.Write(hdrBytes, 0, hdrBytes.Length);
                stream.Flush();

                Stopwatch batchSw = Stopwatch.StartNew();
                int total = orderItems.Count;
                int workerCount = Math.Min(concurrency, total);
                int nextIdx = -1;
                int doneCount = 0;
                int consecutiveTransient = 0;
                bool breakerTripped = false;
                bool streamBroken = false;
                long rateLimitUntilTicks = 0;
                object stateLock = new object();
                object writeLock = new object();

                Log("[STREAM_BATCH] Start batch=" + batchId + " total=" + total + " concurrency=" + workerCount);

                if (workerCount > 0)
                {
                    int activeWorkers = workerCount;
                    using (ManualResetEvent allDone = new ManualResetEvent(false))
                    {
                        for (int w = 0; w < workerCount; w++)
                        {
                            ThreadPool.QueueUserWorkItem(delegate
                            {
                                try
                                {
                                    while (!batchState.Cancelled && !breakerTripped && !streamBroken)
                                    {
                                        int idx = Interlocked.Increment(ref nextIdx);
                                        if (idx >= total) break;

                                        while (!batchState.Cancelled && !breakerTripped && !streamBroken)
                                        {
                                            long waitMs = (Interlocked.Read(ref rateLimitUntilTicks) - DateTime.UtcNow.Ticks) / TimeSpan.TicksPerMillisecond;
                                            if (waitMs <= 0) break;
                                            Thread.Sleep((int)Math.Min(waitMs, 250));
                                        }
                                        if (batchState.Cancelled || breakerTripped || streamBroken) break;

                                        KeyValuePair<string, string> entry = orderItems[idx];
                                        TurboCallResult callRes = new TurboCallResult();
                                        int attemptsUsed = 0;

                                        for (int attempt = 1; attempt <= maxAttempts; attempt++)
                                        {
                                            attemptsUsed = attempt;
                                            callRes = SendOrderToTurboCore(entry.Value, "STREAM");
                                            LastActivityUtc = DateTime.UtcNow;

                                            if (callRes.HttpStatus == 429 || callRes.HttpStatus == 503)
                                            {
                                                long coolUntil = DateTime.UtcNow.AddMilliseconds(2200).Ticks;
                                                lock (stateLock)
                                                {
                                                    if (coolUntil > Interlocked.Read(ref rateLimitUntilTicks))
                                                    {
                                                        Interlocked.Exchange(ref rateLimitUntilTicks, coolUntil);
                                                    }
                                                }
                                            }

                                            if (!callRes.Transient || attempt == maxAttempts || batchState.Cancelled || streamBroken)
                                            {
                                                break;
                                            }

                                            int waitTotalMs = 450 * (1 << (attempt - 1));
                                            int slept = 0;
                                            while (slept < waitTotalMs && !batchState.Cancelled && !streamBroken)
                                            {
                                                int step = Math.Min(100, waitTotalMs - slept);
                                                Thread.Sleep(step);
                                                slept += step;
                                            }
                                            if (batchState.Cancelled || streamBroken) break;
                                        }

                                        lock (stateLock)
                                        {
                                            doneCount++;
                                            if (callRes.Transient)
                                            {
                                                consecutiveTransient++;
                                                if (consecutiveTransient >= Math.Max(4, workerCount))
                                                {
                                                    breakerTripped = true;
                                                }
                                            }
                                            else
                                            {
                                                consecutiveTransient = 0;
                                            }
                                        }

                                        string trimmedRes = (callRes.ResponseJson ?? "").Trim();
                                        if (!trimmedRes.StartsWith("{") || !trimmedRes.EndsWith("}"))
                                        {
                                            trimmedRes = new JavaScriptSerializer().Serialize(new Dictionary<string, object>
                                            {
                                                { "success", false },
                                                { "error_msg", string.IsNullOrEmpty(trimmedRes) ? "Invalid response" : trimmedRes }
                                            });
                                        }

                                        string lineJson = "{\"type\":\"item\",\"rowKey\":" + entry.Key +
                                            ",\"attempts\":" + attemptsUsed +
                                            ",\"httpStatus\":" + callRes.HttpStatus +
                                            ",\"transient\":" + (callRes.Transient ? "true" : "false") +
                                            ",\"elapsedMs\":" + callRes.ElapsedMs +
                                            ",\"res\":" + trimmedRes + "}\n";

                                        lock (writeLock)
                                        {
                                            if (!streamBroken)
                                            {
                                                try
                                                {
                                                    WriteHttpChunk(stream, Utf8NoBom.GetBytes(lineJson));
                                                }
                                                catch
                                                {
                                                    streamBroken = true;
                                                }
                                            }
                                        }
                                    }
                                }
                                finally
                                {
                                    if (Interlocked.Decrement(ref activeWorkers) == 0) allDone.Set();
                                }
                            });
                        }
                        allDone.WaitOne();
                    }
                }

                batchSw.Stop();
                Log("[STREAM_BATCH] End batch=" + batchId + " done=" + doneCount + "/" + total + " cancelled=" + batchState.Cancelled + " breaker=" + breakerTripped + " in " + batchSw.ElapsedMilliseconds + "ms");

                if (!streamBroken)
                {
                    string summaryJson = "{\"type\":\"summary\",\"batchId\":" + new JavaScriptSerializer().Serialize(batchId) +
                        ",\"done\":" + doneCount +
                        ",\"total\":" + total +
                        ",\"cancelled\":" + (batchState.Cancelled ? "true" : "false") +
                        ",\"breakerTripped\":" + (breakerTripped ? "true" : "false") +
                        ",\"elapsedMs\":" + batchSw.ElapsedMilliseconds + "}\n";
                    try
                    {
                        WriteHttpChunk(stream, Utf8NoBom.GetBytes(summaryJson));
                        byte[] endChunk = Encoding.ASCII.GetBytes("0\r\n\r\n");
                        stream.Write(endChunk, 0, endChunk.Length);
                        stream.Flush();
                    }
                    catch { }
                }
            }
            catch (Exception ex)
            {
                Log("[STREAM_BATCH] Exception: " + ex.Message);
                try { SendJsonError(stream, ex.Message); } catch { }
            }
            finally
            {
                if (!string.IsNullOrEmpty(batchId))
                {
                    lock (BatchLock) { ActiveBatches.Remove(batchId); }
                }
            }
        }

        private static void SendNetworkError(NetworkStream stream, string message, bool isTimeout)
        {
            JavaScriptSerializer jss = new JavaScriptSerializer();
            string payload = jss.Serialize(new Dictionary<string, object>
            {
                { "success", false },
                { "network", true },
                { "timeout", isTimeout },
                { "error_msg", message }
            });
            SendResponse(stream, "200 OK", "application/json; charset=utf-8", payload);
        }

        private static void HandleOcrReceipt(NetworkStream stream, string body)
        {
            try
            {
                JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 50 * 1024 * 1024 };
                var reqDict = jss.Deserialize<Dictionary<string, object>>(body);
                string base64 = reqDict != null && reqDict.ContainsKey("imageBase64") ? Convert.ToString(reqDict["imageBase64"]) : "";
                if (string.IsNullOrEmpty(base64))
                {
                    SendResponse(stream, "200 OK", "application/json; charset=utf-8", "{\"success\":false,\"text\":\"\",\"error\":\"No image data\"}");
                    return;
                }

                int commaIdx = base64.IndexOf(',');
                if (commaIdx >= 0) base64 = base64.Substring(commaIdx + 1);

                byte[] imgBytes = Convert.FromBase64String(base64);
                string tempImg = Path.Combine(Path.GetTempPath(), "receipt_ocr_" + Guid.NewGuid().ToString("N") + ".png");
                File.WriteAllBytes(tempImg, imgBytes);

                string ps1Script = Path.Combine(AppDir ?? AppDomain.CurrentDomain.BaseDirectory, "ocr_service.ps1");
                if (!File.Exists(ps1Script))
                {
                    SendResponse(stream, "200 OK", "application/json; charset=utf-8", "{\"success\":false,\"text\":\"\",\"error\":\"OCR script missing\"}");
                    try { File.Delete(tempImg); } catch { }
                    return;
                }

                ProcessStartInfo psi = new ProcessStartInfo
                {
                    FileName = "powershell",
                    Arguments = string.Format("-NoProfile -ExecutionPolicy Bypass -File \"{0}\" \"{1}\"", ps1Script, tempImg),
                    RedirectStandardOutput = true,
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    StandardOutputEncoding = Encoding.UTF8
                };

                string jsonResult = "";
                using (Process p = Process.Start(psi))
                {
                    jsonResult = p.StandardOutput.ReadToEnd();
                    p.WaitForExit(10000);
                }

                try { File.Delete(tempImg); } catch { }

                if (string.IsNullOrEmpty(jsonResult) || !jsonResult.Trim().StartsWith("{"))
                {
                    jsonResult = "{\"success\":false,\"text\":\"\"}";
                }

                SendResponse(stream, "200 OK", "application/json; charset=utf-8", jsonResult.Trim());
            }
            catch (Exception ex)
            {
                SendResponse(stream, "200 OK", "application/json; charset=utf-8", "{\"success\":false,\"text\":\"\",\"error\":" + (new JavaScriptSerializer().Serialize(ex.Message)) + "}");
            }
        }

        private static readonly object PortalAuthLock = new object();
        private static string CachedPortalToken = "";
        private static string CachedPortalEmail = "";
        private static string CachedPortalClientName = "";
        private static string CachedPortalCompanyName = "";
        private static int CachedPortalClientId = 0;

        private static void ReadConfigTurboPortalCreds(out string cfgEmail, out string cfgPass, out string cfgBaseUrl)
        {
            if (string.IsNullOrEmpty(CachedCfgTurboEmail) && string.IsNullOrEmpty(CachedCfgTurboPass))
            {
                RefreshTurboConfigCache();
            }
            cfgEmail = CachedCfgTurboEmail ?? "";
            cfgPass = CachedCfgTurboPass ?? "";
            cfgBaseUrl = !string.IsNullOrEmpty(CachedCfgBaseUrl) ? CachedCfgBaseUrl : "https://platform.turbo.info";
        }

        private static string TurboPortalHttpCall(string url, string method, string bearerToken, string jsonBody, out int httpStatus)
        {
            httpStatus = 0;
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(url);
                req.Proxy = null;
                req.KeepAlive = true;
                req.ConnectionGroupName = "turbo_portal_pool";
                req.AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate;
                req.ServicePoint.Expect100Continue = false;
                req.ServicePoint.UseNagleAlgorithm = false;
                req.ServicePoint.ConnectionLimit = 128;
                req.Method = method;
                req.Accept = "application/json";
                req.ContentType = "application/json; charset=utf-8";
                req.UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36";
                req.Headers["lang"] = "ar";
                if (!string.IsNullOrEmpty(bearerToken))
                {
                    req.Headers["Authorization"] = "Bearer " + bearerToken;
                }
                req.Timeout = 12000;
                req.ReadWriteTimeout = 12000;

                if (method == "POST" || method == "PUT")
                {
                    byte[] postBytes = Utf8NoBom.GetBytes(string.IsNullOrEmpty(jsonBody) ? "{}" : jsonBody);
                    req.ContentLength = postBytes.Length;
                    using (Stream rs = req.GetRequestStream())
                    {
                        rs.Write(postBytes, 0, postBytes.Length);
                    }
                }

                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                using (StreamReader sr = new StreamReader(resp.GetResponseStream(), Utf8NoBom))
                {
                    httpStatus = (int)resp.StatusCode;
                    return sr.ReadToEnd() ?? "";
                }
            }
            catch (WebException wex)
            {
                if (wex.Response != null)
                {
                    HttpWebResponse hResp = wex.Response as HttpWebResponse;
                    if (hResp != null) httpStatus = (int)hResp.StatusCode;
                    using (wex.Response)
                    using (StreamReader sr = new StreamReader(wex.Response.GetResponseStream(), Utf8NoBom))
                    {
                        return sr.ReadToEnd() ?? "";
                    }
                }
                throw;
            }
        }

        private static string EnsureTurboPortalToken(string reqEmail, string reqPass, string reqToken, bool forceRefresh, out string errMsg)
        {
            errMsg = "";
            if (!forceRefresh && !string.IsNullOrEmpty(reqToken)) return reqToken;
            string cfgEmail, cfgPass, cfgBaseUrl;
            ReadConfigTurboPortalCreds(out cfgEmail, out cfgPass, out cfgBaseUrl);
            string email = !string.IsNullOrEmpty(reqEmail) ? reqEmail.Trim() : cfgEmail;
            string pass = !string.IsNullOrEmpty(reqPass) ? reqPass : cfgPass;

            lock (PortalAuthLock)
            {
                if (!forceRefresh && !string.IsNullOrEmpty(CachedPortalToken) && string.Equals(CachedPortalEmail, email, StringComparison.OrdinalIgnoreCase))
                {
                    return CachedPortalToken;
                }

                if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(pass))
                {
                    errMsg = "بيانات دخول حساب تربو (البريد وكلمة المرور) غير مسجلة";
                    return "";
                }

                try
                {
                    JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 20 * 1024 * 1024 };
                    string loginPayload = jss.Serialize(new Dictionary<string, object>
                    {
                        { "email", email },
                        { "password", pass },
                        { "acceptTerms", true }
                    });
                    int status;
                    string raw = TurboPortalHttpCall(cfgBaseUrl + "/api/client/login2", "POST", null, loginPayload, out status);
                    var resp = jss.Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(raw) ? "{}" : raw);
                    var data = (resp != null && resp.ContainsKey("data")) ? (resp["data"] as Dictionary<string, object>) : null;
                    string tok = (data != null && data.ContainsKey("access_token")) ? Convert.ToString(data["access_token"]) : "";
                    if (string.IsNullOrEmpty(tok))
                    {
                        errMsg = (resp != null && resp.ContainsKey("message")) ? Convert.ToString(resp["message"]) : "تعذر تسجيل الدخول في حساب تربو";
                        return "";
                    }
                    CachedPortalToken = tok;
                    CachedPortalEmail = email;
                    CachedPortalClientName = (data != null && data.ContainsKey("client_name")) ? Convert.ToString(data["client_name"]) : "";
                    CachedPortalCompanyName = (data != null && data.ContainsKey("company_name")) ? Convert.ToString(data["company_name"]) : "";
                    if (data != null && data.ContainsKey("client_id"))
                    {
                        int.TryParse(Convert.ToString(data["client_id"]), out CachedPortalClientId);
                    }
                    Log("[TURBO_PORTAL_AUTH] Logged in successfully for " + email + " client_id=" + CachedPortalClientId);
                    return CachedPortalToken;
                }
                catch (Exception ex)
                {
                    errMsg = "خطأ اتصال بسيرفر تربو: " + ex.Message;
                    return "";
                }
            }
        }

        private static string CallTurboPortalAuthed(string pathAndQuery, string method, string jsonBody, string email, string pass, string clientToken, out string activeToken, out string errMsg)
        {
            activeToken = EnsureTurboPortalToken(email, pass, clientToken, false, out errMsg);
            if (string.IsNullOrEmpty(activeToken)) return null;

            string cfgEmail, cfgPass, cfgBaseUrl;
            ReadConfigTurboPortalCreds(out cfgEmail, out cfgPass, out cfgBaseUrl);
            string url = cfgBaseUrl + "/api/client" + pathAndQuery;

            int status = 0;
            string raw = null;
            for (int tries = 0; tries < 2; tries++)
            {
                try
                {
                    raw = TurboPortalHttpCall(url, method, activeToken, jsonBody, out status);
                    if (status == 401)
                    {
                        activeToken = EnsureTurboPortalToken(email, pass, null, true, out errMsg);
                        if (string.IsNullOrEmpty(activeToken)) return null;
                        raw = TurboPortalHttpCall(url, method, activeToken, jsonBody, out status);
                    }
                    break;
                }
                catch (WebException wex)
                {
                    if (tries == 0 && wex.Status == WebExceptionStatus.Timeout)
                    {
                        Thread.Sleep(250);
                        continue;
                    }
                    throw;
                }
            }
            if (status < 200 || status >= 300)
            {
                errMsg = "HTTP " + status + ": " + (raw != null && raw.Length > 200 ? raw.Substring(0, 200) : raw);
            }
            return raw;
        }

        private static void HandleTurboPortalLogin(NetworkStream stream, string body)
        {
            try
            {
                JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 20 * 1024 * 1024 };
                var req = jss.Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(body) ? "{}" : body);
                string email = (req != null && req.ContainsKey("email")) ? Convert.ToString(req["email"]) : "";
                string pass = (req != null && req.ContainsKey("password")) ? Convert.ToString(req["password"]) : "";
                string err;
                string tok = EnsureTurboPortalToken(email, pass, null, true, out err);
                if (string.IsNullOrEmpty(tok))
                {
                    SendJsonError(stream, err);
                    return;
                }
                string outJson = jss.Serialize(new Dictionary<string, object>
                {
                    { "success", true },
                    { "token", tok },
                    { "email", CachedPortalEmail },
                    { "clientId", CachedPortalClientId },
                    { "clientName", CachedPortalClientName },
                    { "companyName", CachedPortalCompanyName }
                });
                SendResponse(stream, "200 OK", "application/json; charset=utf-8", outJson);
            }
            catch (Exception ex)
            {
                SendJsonError(stream, ex.Message);
            }
        }

        private static void HandleTurboPortalMissions(NetworkStream stream, string body)
        {
            try
            {
                JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 50 * 1024 * 1024 };
                var req = jss.Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(body) ? "{}" : body);
                string email = (req != null && req.ContainsKey("email")) ? Convert.ToString(req["email"]) : "";
                string pass = (req != null && req.ContainsKey("password")) ? Convert.ToString(req["password"]) : "";
                string tok = (req != null && req.ContainsKey("token")) ? Convert.ToString(req["token"]) : "";

                int page = 1;
                int perPage = 60;
                if (req != null && req.ContainsKey("page")) int.TryParse(Convert.ToString(req["page"]), out page);
                if (req != null && req.ContainsKey("perPage")) int.TryParse(Convert.ToString(req["perPage"]), out perPage);
                if (page < 1) page = 1;
                if (perPage < 5) perPage = 50;

                StringBuilder qs = new StringBuilder();
                qs.Append("/mission/all?page=").Append(page)
                  .Append("&per_page=").Append(perPage)
                  .Append("&sort_by=code&sort_order=desc");

                if (req != null && req.ContainsKey("type") && !string.IsNullOrEmpty(Convert.ToString(req["type"])) && Convert.ToString(req["type"]) != "all")
                {
                    qs.Append("&type=").Append(Uri.EscapeDataString(Convert.ToString(req["type"])));
                }
                if (req != null && req.ContainsKey("statusId") && !string.IsNullOrEmpty(Convert.ToString(req["statusId"])) && Convert.ToString(req["statusId"]) != "all")
                {
                    qs.Append("&status_id=").Append(Uri.EscapeDataString(Convert.ToString(req["statusId"])));
                }
                if (req != null && req.ContainsKey("code") && !string.IsNullOrEmpty(Convert.ToString(req["code"])))
                {
                    qs.Append("&code=").Append(Uri.EscapeDataString(Convert.ToString(req["code"]).Trim()));
                }

                string activeTok, err;
                string raw = CallTurboPortalAuthed(qs.ToString(), "POST", "{}", email, pass, tok, out activeTok, out err);
                if (string.IsNullOrEmpty(raw))
                {
                    SendJsonError(stream, string.IsNullOrEmpty(err) ? "تعذر سحب المهمات من تربو" : err);
                    return;
                }

                var parsed = jss.Deserialize<Dictionary<string, object>>(raw);
                object feed = (parsed != null && parsed.ContainsKey("feed")) ? parsed["feed"] : new ArrayList();
                int feedCount = 0;
                if (parsed != null && parsed.ContainsKey("feed_count")) int.TryParse(Convert.ToString(parsed["feed_count"]), out feedCount);

                string respJson = jss.Serialize(new Dictionary<string, object>
                {
                    { "success", true },
                    { "token", activeTok },
                    { "total", feedCount },
                    { "missions", feed }
                });
                SendResponse(stream, "200 OK", "application/json; charset=utf-8", respJson);
            }
            catch (Exception ex)
            {
                SendJsonError(stream, ex.Message);
            }
        }

        private static readonly string[] MissionShipmentKeepFields = new string[]
        {
            "id", "code", "receiver_name", "receiver", "receiver_phone", "phone1",
            "amount_to_collect", "amount_to_be_collected", "shipping_cost", "supplied_amount",
            "invoice_number", "state_id", "state_name", "ai_state", "city_id", "city_name",
            "ai_city", "area_name", "address", "landmark", "branch_name", "captain_name",
            "captain_notes", "notes", "accepted_date", "created_at", "status_id",
            "status_slug", "status_name", "return_reason_note", "sub_sender"
        };

        private static readonly string[] MissionTrxKeepFields = new string[]
        {
            "id", "code", "type", "type_value", "reason", "amount", "for_id",
            "notes", "first_name", "last_name", "created_at"
        };

        private static ArrayList SlimDictList(object rawListObj, string[] keepFields)
        {
            ArrayList outList = new ArrayList();
            IList srcList = rawListObj as IList;
            if (srcList == null) return outList;
            foreach (object itemObj in srcList)
            {
                var item = itemObj as Dictionary<string, object>;
                if (item == null) continue;
                var slim = new Dictionary<string, object>();
                for (int i = 0; i < keepFields.Length; i++)
                {
                    string f = keepFields[i];
                    object val;
                    if (item.TryGetValue(f, out val) && val != null)
                    {
                        if (val is string && string.IsNullOrEmpty((string)val)) continue;
                        slim[f] = val;
                    }
                }
                outList.Add(slim);
            }
            return outList;
        }

        private static Dictionary<string, object> SlimMissionRequest(Dictionary<string, object> reqObj)
        {
            if (reqObj == null) return null;
            var slim = new Dictionary<string, object>();
            if (reqObj.ContainsKey("id")) slim["id"] = reqObj["id"];
            if (reqObj.ContainsKey("amount")) slim["amount"] = reqObj["amount"];
            return slim;
        }

        private static void HandleTurboPortalMissionDetails(NetworkStream stream, string body)
        {
            try
            {
                JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 50 * 1024 * 1024 };
                var req = jss.Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(body) ? "{}" : body);
                string email = (req != null && req.ContainsKey("email")) ? Convert.ToString(req["email"]) : "";
                string pass = (req != null && req.ContainsKey("password")) ? Convert.ToString(req["password"]) : "";
                string tok = (req != null && req.ContainsKey("token")) ? Convert.ToString(req["token"]) : "";

                List<string> ids = new List<string>();
                if (req != null && req.ContainsKey("ids") && req["ids"] is IList)
                {
                    foreach (object o in (IList)req["ids"])
                    {
                        string s = Convert.ToString(o).Trim();
                        if (!string.IsNullOrEmpty(s) && !ids.Contains(s)) ids.Add(s);
                    }
                }
                else if (req != null && req.ContainsKey("id"))
                {
                    string s = Convert.ToString(req["id"]).Trim();
                    if (!string.IsNullOrEmpty(s)) ids.Add(s);
                }

                if (ids.Count == 0)
                {
                    SendJsonError(stream, "لم يتم تحديد رقم المهمة");
                    return;
                }

                string err;
                string activeTok = EnsureTurboPortalToken(email, pass, tok, false, out err);
                if (string.IsNullOrEmpty(activeTok))
                {
                    SendJsonError(stream, err);
                    return;
                }

                Dictionary<string, object>[] results = new Dictionary<string, object>[ids.Count];
                Dictionary<string, string> errors = new Dictionary<string, string>();
                object errorsLock = new object();
                int workerCount = Math.Min(16, ids.Count);
                int nextIdx = -1;
                int activeWorkers = workerCount;

                using (ManualResetEvent doneEvt = new ManualResetEvent(false))
                {
                    for (int w = 0; w < workerCount; w++)
                    {
                        ThreadPool.QueueUserWorkItem(delegate
                        {
                            try
                            {
                                JavaScriptSerializer wJss = new JavaScriptSerializer { MaxJsonLength = 50 * 1024 * 1024 };
                                while (true)
                                {
                                    int idx = Interlocked.Increment(ref nextIdx);
                                    if (idx >= ids.Count) break;
                                    string mId = ids[idx];
                                    try
                                    {
                                        string wTok, wErr;
                                        string raw = CallTurboPortalAuthed("/mission/show?id=" + Uri.EscapeDataString(mId), "GET", null, email, pass, activeTok, out wTok, out wErr);
                                        if (!string.IsNullOrEmpty(wTok)) activeTok = wTok;
                                        if (!string.IsNullOrEmpty(raw))
                                        {
                                            var dObj = wJss.Deserialize<Dictionary<string, object>>(raw);
                                            var payload = (dObj != null && dObj.ContainsKey("data") && dObj["data"] is Dictionary<string, object>)
                                                ? (Dictionary<string, object>)dObj["data"]
                                                : ((dObj != null && dObj.ContainsKey("feed") && dObj["feed"] is Dictionary<string, object>)
                                                    ? (Dictionary<string, object>)dObj["feed"]
                                                    : dObj);
                                            if (payload != null && (payload.ContainsKey("request") || payload.ContainsKey("shipments") || payload.ContainsKey("transactions")))
                                            {
                                                var reqObj = payload.ContainsKey("request") ? (payload["request"] as Dictionary<string, object>) : null;
                                                string resolvedId = (reqObj != null && reqObj.ContainsKey("id")) ? Convert.ToString(reqObj["id"]).Trim() : mId;
                                                if (!string.Equals(resolvedId, mId, StringComparison.OrdinalIgnoreCase))
                                                {
                                                    Log("[TURBO_MISSION_DETAIL] ID mismatch requested=" + mId + " returned=" + resolvedId);
                                                    lock (errorsLock) { errors[mId] = "عدم تطابق رقم المهمة المسترجع من تربو (" + resolvedId + ")"; }
                                                }
                                                else
                                                {
                                                    results[idx] = new Dictionary<string, object>
                                                    {
                                                        { "id", mId },
                                                        { "request", SlimMissionRequest(reqObj) },
                                                        { "request_status_name", payload.ContainsKey("request_status_name") ? payload["request_status_name"] : "" },
                                                        { "shipments", SlimDictList(payload.ContainsKey("shipments") ? payload["shipments"] : null, MissionShipmentKeepFields) },
                                                        { "transactions", SlimDictList(payload.ContainsKey("transactions") ? payload["transactions"] : null, MissionTrxKeepFields) }
                                                    };
                                                }
                                            }
                                            else
                                            {
                                                string apiMsg = (dObj != null && dObj.ContainsKey("message")) ? Convert.ToString(dObj["message"]) : wErr;
                                                lock (errorsLock) { errors[mId] = string.IsNullOrEmpty(apiMsg) ? "استجابة فارغة من سيرفر تربو" : apiMsg; }
                                            }
                                        }
                                        else
                                        {
                                            lock (errorsLock) { errors[mId] = string.IsNullOrEmpty(wErr) ? "لم يرد سيرفر تربو ببيانات للمهمة" : wErr; }
                                        }
                                    }
                                    catch (Exception exInner)
                                    {
                                        Log("[TURBO_MISSION_DETAIL_ERR] id=" + mId + " err=" + exInner.Message);
                                        lock (errorsLock) { errors[mId] = exInner.Message; }
                                    }
                                }
                            }
                            finally
                            {
                                if (Interlocked.Decrement(ref activeWorkers) == 0) doneEvt.Set();
                            }
                        });
                    }
                    doneEvt.WaitOne(45000);
                }

                List<Dictionary<string, object>> cleanResults = new List<Dictionary<string, object>>();
                for (int i = 0; i < results.Length; i++)
                {
                    if (results[i] != null) cleanResults.Add(results[i]);
                }

                string outJson = jss.Serialize(new Dictionary<string, object>
                {
                    { "success", true },
                    { "token", activeTok },
                    { "count", cleanResults.Count },
                    { "details", cleanResults },
                    { "errors", errors }
                });
                SendResponse(stream, "200 OK", "application/json; charset=utf-8", outJson);
            }
            catch (Exception ex)
            {
                SendJsonError(stream, ex.Message);
            }
        }

        private static void HandleTurboPortalMissionDetailsStream(NetworkStream stream, string body)
        {
            try
            {
                JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 50 * 1024 * 1024 };
                var req = jss.Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(body) ? "{}" : body);
                string email = (req != null && req.ContainsKey("email")) ? Convert.ToString(req["email"]) : "";
                string pass = (req != null && req.ContainsKey("password")) ? Convert.ToString(req["password"]) : "";
                string tok = (req != null && req.ContainsKey("token")) ? Convert.ToString(req["token"]) : "";

                List<string> ids = new List<string>();
                if (req != null && req.ContainsKey("ids") && req["ids"] is IList)
                {
                    foreach (object o in (IList)req["ids"])
                    {
                        string s = Convert.ToString(o).Trim();
                        if (!string.IsNullOrEmpty(s) && !ids.Contains(s)) ids.Add(s);
                    }
                }
                if (ids.Count == 0)
                {
                    SendJsonError(stream, "لم يتم تحديد رقم المهمة");
                    return;
                }

                string err;
                string activeTok = EnsureTurboPortalToken(email, pass, tok, false, out err);
                if (string.IsNullOrEmpty(activeTok))
                {
                    SendJsonError(stream, err);
                    return;
                }

                try { stream.WriteTimeout = 120000; } catch { }
                StringBuilder hdr = new StringBuilder();
                hdr.Append("HTTP/1.1 200 OK\r\n");
                hdr.Append("Content-Type: application/x-ndjson; charset=utf-8\r\n");
                hdr.Append("Transfer-Encoding: chunked\r\n");
                AppendSecurityAndCorsHeaders(hdr);
                hdr.Append("Cache-Control: no-cache, no-store, must-revalidate\r\n");
                hdr.Append("Connection: close\r\n\r\n");
                byte[] hdrBytes = Encoding.ASCII.GetBytes(hdr.ToString());
                stream.Write(hdrBytes, 0, hdrBytes.Length);
                stream.Flush();

                int workerCount = Math.Min(16, ids.Count);
                int nextIdx = -1;
                int activeWorkers = workerCount;
                int okCount = 0;
                bool streamBroken = false;
                object writeLock = new object();

                using (ManualResetEvent doneEvt = new ManualResetEvent(false))
                {
                    for (int w = 0; w < workerCount; w++)
                    {
                        ThreadPool.QueueUserWorkItem(delegate
                        {
                            try
                            {
                                JavaScriptSerializer wJss = new JavaScriptSerializer { MaxJsonLength = 50 * 1024 * 1024 };
                                while (!streamBroken)
                                {
                                    int idx = Interlocked.Increment(ref nextIdx);
                                    if (idx >= ids.Count) break;
                                    string mId = ids[idx];
                                    string lineJson = null;
                                    try
                                    {
                                        string wTok, wErr;
                                        string raw = CallTurboPortalAuthed("/mission/show?id=" + Uri.EscapeDataString(mId), "GET", null, email, pass, activeTok, out wTok, out wErr);
                                        if (!string.IsNullOrEmpty(wTok)) activeTok = wTok;
                                        if (!string.IsNullOrEmpty(raw))
                                        {
                                            var dObj = wJss.Deserialize<Dictionary<string, object>>(raw);
                                            var payload = (dObj != null && dObj.ContainsKey("data") && dObj["data"] is Dictionary<string, object>)
                                                ? (Dictionary<string, object>)dObj["data"]
                                                : ((dObj != null && dObj.ContainsKey("feed") && dObj["feed"] is Dictionary<string, object>)
                                                    ? (Dictionary<string, object>)dObj["feed"]
                                                    : dObj);
                                            if (payload != null && (payload.ContainsKey("request") || payload.ContainsKey("shipments") || payload.ContainsKey("transactions")))
                                            {
                                                var reqObj = payload.ContainsKey("request") ? (payload["request"] as Dictionary<string, object>) : null;
                                                string resolvedId = (reqObj != null && reqObj.ContainsKey("id")) ? Convert.ToString(reqObj["id"]).Trim() : mId;
                                                if (!string.Equals(resolvedId, mId, StringComparison.OrdinalIgnoreCase))
                                                {
                                                    lineJson = wJss.Serialize(new Dictionary<string, object> { { "type", "error" }, { "id", mId }, { "error", "عدم تطابق رقم المهمة (" + resolvedId + ")" } }) + "\n";
                                                }
                                                else
                                                {
                                                    var slimDet = new Dictionary<string, object>
                                                    {
                                                        { "id", mId },
                                                        { "request", SlimMissionRequest(reqObj) },
                                                        { "request_status_name", payload.ContainsKey("request_status_name") ? payload["request_status_name"] : "" },
                                                        { "shipments", SlimDictList(payload.ContainsKey("shipments") ? payload["shipments"] : null, MissionShipmentKeepFields) },
                                                        { "transactions", SlimDictList(payload.ContainsKey("transactions") ? payload["transactions"] : null, MissionTrxKeepFields) }
                                                    };
                                                    Interlocked.Increment(ref okCount);
                                                    lineJson = wJss.Serialize(new Dictionary<string, object> { { "type", "item" }, { "id", mId }, { "det", slimDet } }) + "\n";
                                                }
                                            }
                                            else
                                            {
                                                string apiMsg = (dObj != null && dObj.ContainsKey("message")) ? Convert.ToString(dObj["message"]) : wErr;
                                                lineJson = wJss.Serialize(new Dictionary<string, object> { { "type", "error" }, { "id", mId }, { "error", string.IsNullOrEmpty(apiMsg) ? "استجابة فارغة" : apiMsg } }) + "\n";
                                            }
                                        }
                                        else
                                        {
                                            lineJson = wJss.Serialize(new Dictionary<string, object> { { "type", "error" }, { "id", mId }, { "error", string.IsNullOrEmpty(wErr) ? "لم يرد سيرفر تربو" : wErr } }) + "\n";
                                        }
                                    }
                                    catch (Exception exInner)
                                    {
                                        lineJson = wJss.Serialize(new Dictionary<string, object> { { "type", "error" }, { "id", mId }, { "error", exInner.Message } }) + "\n";
                                    }

                                    if (!string.IsNullOrEmpty(lineJson))
                                    {
                                        LastActivityUtc = DateTime.UtcNow;
                                        lock (writeLock)
                                        {
                                            if (!streamBroken)
                                            {
                                                try { WriteHttpChunk(stream, Utf8NoBom.GetBytes(lineJson)); }
                                                catch { streamBroken = true; }
                                            }
                                        }
                                    }
                                }
                            }
                            finally
                            {
                                if (Interlocked.Decrement(ref activeWorkers) == 0) doneEvt.Set();
                            }
                        });
                    }
                    doneEvt.WaitOne(120000);
                }

                if (!streamBroken)
                {
                    string summaryLine = jss.Serialize(new Dictionary<string, object>
                    {
                        { "type", "summary" },
                        { "token", activeTok },
                        { "count", okCount },
                        { "total", ids.Count }
                    }) + "\n";
                    try
                    {
                        WriteHttpChunk(stream, Utf8NoBom.GetBytes(summaryLine));
                        byte[] endChunk = Encoding.ASCII.GetBytes("0\r\n\r\n");
                        stream.Write(endChunk, 0, endChunk.Length);
                        stream.Flush();
                    }
                    catch { }
                }
            }
            catch (Exception ex)
            {
                try { SendJsonError(stream, ex.Message); } catch { }
            }
        }

        private static void HandleTurboPortalCourierShipments(NetworkStream stream, string body)
        {
            try
            {
                JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 50 * 1024 * 1024 };
                var req = jss.Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(body) ? "{}" : body);
                string email = (req != null && req.ContainsKey("email")) ? Convert.ToString(req["email"]) : "";
                string pass = (req != null && req.ContainsKey("password")) ? Convert.ToString(req["password"]) : "";
                string tok = (req != null && req.ContainsKey("token")) ? Convert.ToString(req["token"]) : "";
                bool enrichDetails = true;
                if (req != null && req.ContainsKey("enrichDetails") && req["enrichDetails"] is bool)
                {
                    enrichDetails = (bool)req["enrichDetails"];
                }
                int maxPages = 2;
                if (req != null && req.ContainsKey("maxPages"))
                {
                    int.TryParse(Convert.ToString(req["maxPages"]), out maxPages);
                    if (maxPages < 1) maxPages = 1;
                    if (maxPages > 4) maxPages = 4;
                }
                var cachedCaptains = (req != null && req.ContainsKey("cachedCaptains") && req["cachedCaptains"] is Dictionary<string, object>)
                    ? (Dictionary<string, object>)req["cachedCaptains"]
                    : null;

                List<string> slugs = new List<string>();
                if (req != null && req.ContainsKey("statuses") && req["statuses"] is IList)
                {
                    foreach (object o in (IList)req["statuses"])
                    {
                        string s = Convert.ToString(o).Trim();
                        if (!string.IsNullOrEmpty(s) && !slugs.Contains(s)) slugs.Add(s);
                    }
                }
                if (slugs.Count == 0)
                {
                    slugs.Add("out-for-delivery");
                    slugs.Add("delayed-with-captain");
                }

                string err;
                string activeTok = EnsureTurboPortalToken(email, pass, tok, false, out err);
                if (string.IsNullOrEmpty(activeTok))
                {
                    SendJsonError(stream, err);
                    return;
                }

                List<Dictionary<string, object>> allShipments = new List<Dictionary<string, object>>();
                HashSet<string> seenIds = new HashSet<string>();
                object shipListLock = new object();

                int slugDoneCount = 0;
                using (ManualResetEvent slugEvt = new ManualResetEvent(false))
                {
                    foreach (string slugItem in slugs)
                    {
                        string slug = slugItem;
                        ThreadPool.QueueUserWorkItem(delegate
                        {
                            try
                            {
                                JavaScriptSerializer sJss = new JavaScriptSerializer { MaxJsonLength = 50 * 1024 * 1024 };
                                int page = 1;
                                int perPage = 100;
                                int collectedForSlug = 0;
                                for (int pLoop = 0; pLoop < maxPages; pLoop++)
                                {
                                    string wTok, wErr;
                                    string raw = CallTurboPortalAuthed("/shipments/status/" + Uri.EscapeDataString(slug) + "?page=" + page + "&per_page=" + perPage, "POST", "{}", email, pass, activeTok, out wTok, out wErr);
                                    if (!string.IsNullOrEmpty(wTok)) activeTok = wTok;
                                    if (string.IsNullOrEmpty(raw)) break;

                                    var sObj = sJss.Deserialize<Dictionary<string, object>>(raw);
                                    var respNode = (sObj != null && sObj.ContainsKey("response")) ? (sObj["response"] as Dictionary<string, object>) : sObj;
                                    IList feed = (respNode != null && respNode.ContainsKey("feed")) ? (respNode["feed"] as IList) : null;
                                    if (feed == null || feed.Count == 0) break;

                                    lock (shipListLock)
                                    {
                                        foreach (object itemObj in feed)
                                        {
                                            var item = itemObj as Dictionary<string, object>;
                                            if (item == null) continue;
                                            string idStr = item.ContainsKey("id") ? Convert.ToString(item["id"]) : "";
                                            if (!string.IsNullOrEmpty(idStr) && !seenIds.Contains(idStr))
                                            {
                                                item.Remove("barcode");
                                                item.Remove("captain_photo");
                                                seenIds.Add(idStr);
                                                allShipments.Add(item);
                                            }
                                        }
                                    }

                                    collectedForSlug += feed.Count;
                                    int feedCount = 0;
                                    if (respNode != null && respNode.ContainsKey("feed_count"))
                                    {
                                        int.TryParse(Convert.ToString(respNode["feed_count"]), out feedCount);
                                    }
                                    if (feed.Count < perPage || collectedForSlug >= feedCount || allShipments.Count >= 350) break;
                                    page++;
                                }
                            }
                            catch { }
                            finally
                            {
                                if (Interlocked.Increment(ref slugDoneCount) == slugs.Count) slugEvt.Set();
                            }
                        });
                    }
                    slugEvt.WaitOne(35000);
                }

                if (enrichDetails && allShipments.Count > 0)
                {
                    List<int> toEnrichIndices = new List<int>();
                    for (int si = 0; si < allShipments.Count; si++)
                    {
                        var item = allShipments[si];
                        string idStr = item.ContainsKey("id") ? Convert.ToString(item["id"]) : "";
                        if (string.IsNullOrEmpty(idStr)) continue;
                        if (cachedCaptains != null && cachedCaptains.ContainsKey(idStr) && cachedCaptains[idStr] is Dictionary<string, object>)
                        {
                            var cached = (Dictionary<string, object>)cachedCaptains[idStr];
                            string cPhone = cached.ContainsKey("captain_phone_number_1") ? Convert.ToString(cached["captain_phone_number_1"]).Trim() : "";
                            string cCap = cached.ContainsKey("captain_name") ? Convert.ToString(cached["captain_name"]).Trim() : "";
                            string feedCap = item.ContainsKey("captain_name") ? Convert.ToString(item["captain_name"]).Trim() : "";
                            if (!string.IsNullOrEmpty(cPhone) && (string.IsNullOrEmpty(feedCap) || string.Equals(cCap, feedCap, StringComparison.OrdinalIgnoreCase)))
                            {
                                foreach (var kv in cached)
                                {
                                    if (!item.ContainsKey(kv.Key) || item[kv.Key] == null || string.IsNullOrEmpty(Convert.ToString(item[kv.Key])))
                                    {
                                        item[kv.Key] = kv.Value;
                                    }
                                }
                                continue;
                            }
                        }
                        toEnrichIndices.Add(si);
                    }

                    if (toEnrichIndices.Count > 0)
                    {
                    int workerCount = Math.Min(24, toEnrichIndices.Count);
                    int nextIdx = -1;
                    int activeWorkers = workerCount;
                    using (ManualResetEvent doneEvt = new ManualResetEvent(false))
                    {
                        for (int w = 0; w < workerCount; w++)
                        {
                            ThreadPool.QueueUserWorkItem(delegate
                            {
                                try
                                {
                                    JavaScriptSerializer wJss = new JavaScriptSerializer { MaxJsonLength = 20 * 1024 * 1024 };
                                    while (true)
                                    {
                                        int k = Interlocked.Increment(ref nextIdx);
                                        if (k >= toEnrichIndices.Count) break;
                                        var item = allShipments[toEnrichIndices[k]];
                                        string idStr = item.ContainsKey("id") ? Convert.ToString(item["id"]) : "";
                                        if (string.IsNullOrEmpty(idStr)) continue;
                                        try
                                        {
                                            string wTok, wErr;
                                            string detRaw = CallTurboPortalAuthed("/order/" + Uri.EscapeDataString(idStr), "GET", null, email, pass, activeTok, out wTok, out wErr);
                                            if (!string.IsNullOrEmpty(detRaw))
                                            {
                                                var detObj = wJss.Deserialize<Dictionary<string, object>>(detRaw);
                                                var detData = (detObj != null && detObj.ContainsKey("data")) ? (detObj["data"] as Dictionary<string, object>) : null;
                                                if (detData != null)
                                                {
                                                    var sh = detData.ContainsKey("shipment") ? (detData["shipment"] as Dictionary<string, object>) : null;
                                                    if (sh != null)
                                                    {
                                                        if (sh.ContainsKey("captain_phone_number_1")) item["captain_phone_number_1"] = sh["captain_phone_number_1"];
                                                        if (sh.ContainsKey("captain_phone_number_2")) item["captain_phone_number_2"] = sh["captain_phone_number_2"];
                                                        if (sh.ContainsKey("captain_name") && sh["captain_name"] != null) item["captain_name"] = sh["captain_name"];
                                                        if (sh.ContainsKey("branch_phone_1")) item["branch_phone_1"] = sh["branch_phone_1"];
                                                        if (sh.ContainsKey("branch_name") && sh["branch_name"] != null) item["branch_name"] = sh["branch_name"];
                                                        if (sh.ContainsKey("state_name")) item["state_name"] = sh["state_name"];
                                                        if (sh.ContainsKey("city_name")) item["city_name"] = sh["city_name"];
                                                        if (sh.ContainsKey("ai_state")) item["ai_state"] = sh["ai_state"];
                                                        if (sh.ContainsKey("ai_city")) item["ai_city"] = sh["ai_city"];
                                                        if (sh.ContainsKey("given_to_captain_date")) item["given_to_captain_date"] = sh["given_to_captain_date"];
                                                        if (sh.ContainsKey("accepted_date") && sh["accepted_date"] != null) item["accepted_date"] = sh["accepted_date"];
                                                        if (sh.ContainsKey("invoice_number") && sh["invoice_number"] != null) item["invoice_number"] = sh["invoice_number"];
                                                        if (sh.ContainsKey("captain_notes") && sh["captain_notes"] != null) item["captain_notes"] = sh["captain_notes"];
                                                        if (sh.ContainsKey("notes") && sh["notes"] != null) item["notes"] = sh["notes"];
                                                        if (sh.ContainsKey("sub_sender") && sh["sub_sender"] != null) item["sub_sender"] = sh["sub_sender"];
                                                        if (sh.ContainsKey("second_client") && sh["second_client"] != null) item["second_client"] = sh["second_client"];
                                                        if (sh.ContainsKey("order_summary") && sh["order_summary"] != null) item["order_summary"] = sh["order_summary"];
                                                        if (sh.ContainsKey("reference") && sh["reference"] != null) item["reference"] = sh["reference"];
                                                        if (sh.ContainsKey("sales") && sh["sales"] != null) item["sales"] = sh["sales"];
                                                    }
                                                    var lastDelay = detData.ContainsKey("last_delay") ? (detData["last_delay"] as Dictionary<string, object>) : null;
                                                    if (lastDelay != null)
                                                    {
                                                        item["delay_reason"] = lastDelay.ContainsKey("reason") ? lastDelay["reason"] : (lastDelay.ContainsKey("note") ? lastDelay["note"] : "");
                                                        item["delay_date"] = lastDelay.ContainsKey("delay_date") ? lastDelay["delay_date"] : "";
                                                    }
                                                }
                                            }
                                        }
                                        catch { }
                                    }
                                }
                                finally
                                {
                                    if (Interlocked.Decrement(ref activeWorkers) == 0) doneEvt.Set();
                                }
                            });
                        }
                        doneEvt.WaitOne(50000);
                    }
                    }
                }

                string outJson = jss.Serialize(new Dictionary<string, object>
                {
                    { "success", true },
                    { "token", activeTok },
                    { "count", allShipments.Count },
                    { "shipments", allShipments }
                });
                SendResponse(stream, "200 OK", "application/json; charset=utf-8", outJson);
            }
            catch (Exception ex)
            {
                SendJsonError(stream, ex.Message);
            }
        }

        private static string ExtractReturnedWarehouseStatusName(Dictionary<string, object> item)
        {
            if (item == null || !item.ContainsKey("returned_warehouse_status")) return "";
            var rws = item["returned_warehouse_status"] as Dictionary<string, object>;
            if (rws == null) return "";
            if (rws.ContainsKey("name") && rws["name"] != null) return Convert.ToString(rws["name"]).Trim();
            if (rws.ContainsKey("name_for_client") && rws["name_for_client"] != null) return Convert.ToString(rws["name_for_client"]).Trim();
            return "";
        }

        private static void HandleTurboPortalStatusShipments(NetworkStream stream, string body)
        {
            try
            {
                JavaScriptSerializer jss = new JavaScriptSerializer { MaxJsonLength = 50 * 1024 * 1024 };
                var req = jss.Deserialize<Dictionary<string, object>>(string.IsNullOrEmpty(body) ? "{}" : body);
                string email = (req != null && req.ContainsKey("email")) ? Convert.ToString(req["email"]) : "";
                string pass = (req != null && req.ContainsKey("password")) ? Convert.ToString(req["password"]) : "";
                string tok = (req != null && req.ContainsKey("token")) ? Convert.ToString(req["token"]) : "";

                bool enrichDetails = true;
                if (req != null && req.ContainsKey("enrichDetails") && req["enrichDetails"] is bool)
                {
                    enrichDetails = (bool)req["enrichDetails"];
                }

                int maxPages = 5;
                if (req != null && req.ContainsKey("maxPages"))
                {
                    int.TryParse(Convert.ToString(req["maxPages"]), out maxPages);
                    if (maxPages < 1) maxPages = 1;
                    if (maxPages > 8) maxPages = 8;
                }

                int extraMaxPages = 2;
                if (req != null && req.ContainsKey("extraMaxPages"))
                {
                    int.TryParse(Convert.ToString(req["extraMaxPages"]), out extraMaxPages);
                    if (extraMaxPages < 1) extraMaxPages = 1;
                    if (extraMaxPages > 4) extraMaxPages = 4;
                }

                var cachedCaptains = (req != null && req.ContainsKey("cachedCaptains") && req["cachedCaptains"] is Dictionary<string, object>)
                    ? (Dictionary<string, object>)req["cachedCaptains"]
                    : null;

                List<string> slugs = new List<string>();
                if (req != null && req.ContainsKey("statuses") && req["statuses"] is IList)
                {
                    foreach (object o in (IList)req["statuses"])
                    {
                        string s = Convert.ToString(o).Trim();
                        if (!string.IsNullOrEmpty(s) && !slugs.Contains(s)) slugs.Add(s);
                    }
                }
                if (slugs.Count == 0)
                {
                    slugs.Add("kyd-altnfyth");
                    slugs.Add("out-for-delivery");
                    slugs.Add("delayed-with-captain");
                }

                List<string> extraSlugs = new List<string>();
                if (req != null && req.ContainsKey("extraLookupStatuses") && req["extraLookupStatuses"] is IList)
                {
                    foreach (object o in (IList)req["extraLookupStatuses"])
                    {
                        string s = Convert.ToString(o).Trim();
                        if (!string.IsNullOrEmpty(s) && !slugs.Contains(s) && !extraSlugs.Contains(s)) extraSlugs.Add(s);
                    }
                }

                string err;
                string activeTok = EnsureTurboPortalToken(email, pass, tok, false, out err);
                if (string.IsNullOrEmpty(activeTok))
                {
                    SendJsonError(stream, err);
                    return;
                }

                List<Dictionary<string, object>> allShipments = new List<Dictionary<string, object>>();
                List<Dictionary<string, object>> extraShipments = new List<Dictionary<string, object>>();
                Dictionary<string, int> tabCounts = new Dictionary<string, int>();
                HashSet<string> seenIds = new HashSet<string>();
                HashSet<string> seenExtraIds = new HashSet<string>();
                object shipListLock = new object();

                List<string> combinedSlugs = new List<string>();
                foreach (string s in slugs) combinedSlugs.Add("P:" + s);
                foreach (string s in extraSlugs) combinedSlugs.Add("E:" + s);

                int slugDoneCount = 0;
                if (combinedSlugs.Count > 0)
                {
                    using (ManualResetEvent slugEvt = new ManualResetEvent(false))
                    {
                        foreach (string entryItem in combinedSlugs)
                        {
                            string entry = entryItem;
                            ThreadPool.QueueUserWorkItem(delegate
                            {
                                try
                                {
                                    bool isPrimary = entry.StartsWith("P:");
                                    string slug = entry.Substring(2);
                                    int limitPages = isPrimary ? maxPages : extraMaxPages;
                                    JavaScriptSerializer sJss = new JavaScriptSerializer { MaxJsonLength = 50 * 1024 * 1024 };
                                    int page = 1;
                                    int perPage = 100;
                                    int collectedForSlug = 0;
                                    for (int pLoop = 0; pLoop < limitPages; pLoop++)
                                    {
                                        string wTok, wErr;
                                        string raw = CallTurboPortalAuthed("/shipments/status/" + Uri.EscapeDataString(slug) + "?page=" + page + "&per_page=" + perPage, "POST", "{}", email, pass, activeTok, out wTok, out wErr);
                                        if (!string.IsNullOrEmpty(wTok)) activeTok = wTok;
                                        if (string.IsNullOrEmpty(raw)) break;

                                        var sObj = sJss.Deserialize<Dictionary<string, object>>(raw);
                                        var respNode = (sObj != null && sObj.ContainsKey("response")) ? (sObj["response"] as Dictionary<string, object>) : sObj;
                                        int feedCount = 0;
                                        if (respNode != null && respNode.ContainsKey("feed_count"))
                                        {
                                            int.TryParse(Convert.ToString(respNode["feed_count"]), out feedCount);
                                        }
                                        lock (shipListLock)
                                        {
                                            if (!tabCounts.ContainsKey(slug) || feedCount > tabCounts[slug])
                                            {
                                                tabCounts[slug] = feedCount;
                                            }
                                        }

                                        IList feed = (respNode != null && respNode.ContainsKey("feed")) ? (respNode["feed"] as IList) : null;
                                        if (feed == null || feed.Count == 0) break;

                                        lock (shipListLock)
                                        {
                                            foreach (object itemObj in feed)
                                            {
                                                var item = itemObj as Dictionary<string, object>;
                                                if (item == null) continue;
                                                string idStr = item.ContainsKey("id") ? Convert.ToString(item["id"]) : "";
                                                if (string.IsNullOrEmpty(idStr)) continue;

                                                string rwName = ExtractReturnedWarehouseStatusName(item);
                                                item.Remove("barcode");
                                                item.Remove("captain_photo");
                                                item.Remove("returned_warehouse_status");
                                                if (!string.IsNullOrEmpty(rwName)) item["returned_warehouse_name"] = rwName;
                                                item["_tab_slug"] = slug;

                                                if (isPrimary)
                                                {
                                                    if (!seenIds.Contains(idStr))
                                                    {
                                                        seenIds.Add(idStr);
                                                        allShipments.Add(item);
                                                    }
                                                }
                                                else
                                                {
                                                    if (!seenIds.Contains(idStr) && !seenExtraIds.Contains(idStr))
                                                    {
                                                        seenExtraIds.Add(idStr);
                                                        var slimExtra = new Dictionary<string, object>();
                                                        string[] keepKeys = new string[] {
                                                            "id", "code", "invoice_number", "receiver", "phone1", "phone2",
                                                            "status_text", "status_slug", "_tab_slug", "amount_to_be_collected",
                                                            "old_amount_to_collect", "returned_reason", "returned_warehouse_name",
                                                            "location", "current_branch_name", "captain_name", "notes",
                                                            "created_at", "updated_at"
                                                        };
                                                        for (int ki = 0; ki < keepKeys.Length; ki++)
                                                        {
                                                            string kk = keepKeys[ki];
                                                            if (item.ContainsKey(kk) && item[kk] != null) slimExtra[kk] = item[kk];
                                                        }
                                                        extraShipments.Add(slimExtra);
                                                    }
                                                }
                                            }
                                        }

                                        collectedForSlug += feed.Count;
                                        if (feed.Count < perPage || (feedCount > 0 && collectedForSlug >= feedCount) || (isPrimary && allShipments.Count >= 500)) break;
                                        page++;
                                    }
                                }
                                catch { }
                                finally
                                {
                                    if (Interlocked.Increment(ref slugDoneCount) == combinedSlugs.Count) slugEvt.Set();
                                }
                            });
                        }
                        slugEvt.WaitOne(45000);
                    }
                }

                if (seenIds.Count > 0 && extraShipments.Count > 0)
                {
                    extraShipments.RemoveAll(delegate(Dictionary<string, object> x)
                    {
                        string xId = x.ContainsKey("id") ? Convert.ToString(x["id"]) : "";
                        return !string.IsNullOrEmpty(xId) && seenIds.Contains(xId);
                    });
                }

                if (enrichDetails && allShipments.Count > 0)
                {
                    List<int> toEnrichIndices = new List<int>();
                    for (int si = 0; si < allShipments.Count; si++)
                    {
                        var item = allShipments[si];
                        string idStr = item.ContainsKey("id") ? Convert.ToString(item["id"]) : "";
                        if (string.IsNullOrEmpty(idStr)) continue;
                        if (cachedCaptains != null && cachedCaptains.ContainsKey(idStr) && cachedCaptains[idStr] is Dictionary<string, object>)
                        {
                            var cached = (Dictionary<string, object>)cachedCaptains[idStr];
                            string cPhone = cached.ContainsKey("captain_phone_number_1") ? Convert.ToString(cached["captain_phone_number_1"]).Trim() : "";
                            string cCap = cached.ContainsKey("captain_name") ? Convert.ToString(cached["captain_name"]).Trim() : "";
                            string feedCap = item.ContainsKey("captain_name") ? Convert.ToString(item["captain_name"]).Trim() : "";
                            if (!string.IsNullOrEmpty(cPhone) && (string.IsNullOrEmpty(feedCap) || string.Equals(cCap, feedCap, StringComparison.OrdinalIgnoreCase)))
                            {
                                foreach (var kv in cached)
                                {
                                    if (!item.ContainsKey(kv.Key) || item[kv.Key] == null || string.IsNullOrEmpty(Convert.ToString(item[kv.Key])))
                                    {
                                        item[kv.Key] = kv.Value;
                                    }
                                }
                                continue;
                            }
                        }
                        toEnrichIndices.Add(si);
                    }

                    if (toEnrichIndices.Count > 0)
                    {
                        int workerCount = Math.Min(24, toEnrichIndices.Count);
                        int nextIdx = -1;
                        int activeWorkers = workerCount;
                        using (ManualResetEvent doneEvt = new ManualResetEvent(false))
                        {
                            for (int w = 0; w < workerCount; w++)
                            {
                                ThreadPool.QueueUserWorkItem(delegate
                                {
                                    try
                                    {
                                        JavaScriptSerializer wJss = new JavaScriptSerializer { MaxJsonLength = 20 * 1024 * 1024 };
                                        while (true)
                                        {
                                            int k = Interlocked.Increment(ref nextIdx);
                                            if (k >= toEnrichIndices.Count) break;
                                            var item = allShipments[toEnrichIndices[k]];
                                            string idStr = item.ContainsKey("id") ? Convert.ToString(item["id"]) : "";
                                            if (string.IsNullOrEmpty(idStr)) continue;
                                            try
                                            {
                                                string wTok, wErr;
                                                string detRaw = CallTurboPortalAuthed("/order/" + Uri.EscapeDataString(idStr), "GET", null, email, pass, activeTok, out wTok, out wErr);
                                                if (!string.IsNullOrEmpty(detRaw))
                                                {
                                                    var detObj = wJss.Deserialize<Dictionary<string, object>>(detRaw);
                                                    var detData = (detObj != null && detObj.ContainsKey("data")) ? (detObj["data"] as Dictionary<string, object>) : null;
                                                    if (detData != null)
                                                    {
                                                        var sh = detData.ContainsKey("shipment") ? (detData["shipment"] as Dictionary<string, object>) : null;
                                                        if (sh != null)
                                                        {
                                                            if (sh.ContainsKey("captain_phone_number_1") && sh["captain_phone_number_1"] != null) item["captain_phone_number_1"] = sh["captain_phone_number_1"];
                                                            if (sh.ContainsKey("captain_phone_number_2") && sh["captain_phone_number_2"] != null) item["captain_phone_number_2"] = sh["captain_phone_number_2"];
                                                            if (sh.ContainsKey("captain_name") && sh["captain_name"] != null) item["captain_name"] = sh["captain_name"];
                                                            if (sh.ContainsKey("branch_name") && sh["branch_name"] != null) item["branch_name"] = sh["branch_name"];
                                                            if (sh.ContainsKey("state_name") && sh["state_name"] != null) item["state_name"] = sh["state_name"];
                                                            if (sh.ContainsKey("city_name") && sh["city_name"] != null) item["city_name"] = sh["city_name"];
                                                            if (sh.ContainsKey("ai_state") && sh["ai_state"] != null) item["ai_state"] = sh["ai_state"];
                                                            if (sh.ContainsKey("ai_city") && sh["ai_city"] != null) item["ai_city"] = sh["ai_city"];
                                                            if (sh.ContainsKey("accepted_date") && sh["accepted_date"] != null) item["accepted_date"] = sh["accepted_date"];
                                                            if (sh.ContainsKey("invoice_number") && sh["invoice_number"] != null) item["invoice_number"] = sh["invoice_number"];
                                                            if (sh.ContainsKey("return_reason_note") && sh["return_reason_note"] != null) item["return_reason_note"] = sh["return_reason_note"];
                                                            if (sh.ContainsKey("captain_notes") && sh["captain_notes"] != null) item["captain_notes"] = sh["captain_notes"];
                                                            if (sh.ContainsKey("notes") && sh["notes"] != null) item["notes"] = sh["notes"];
                                                            if (sh.ContainsKey("sub_sender") && sh["sub_sender"] != null) item["sub_sender"] = sh["sub_sender"];
                                                            if (sh.ContainsKey("order_summary") && sh["order_summary"] != null) item["order_summary"] = sh["order_summary"];
                                                            if (sh.ContainsKey("sales") && sh["sales"] != null) item["sales"] = sh["sales"];
                                                        }
                                                        var lastDelay = detData.ContainsKey("last_delay") ? (detData["last_delay"] as Dictionary<string, object>) : null;
                                                        if (lastDelay != null)
                                                        {
                                                            item["delay_reason"] = lastDelay.ContainsKey("reason") ? lastDelay["reason"] : (lastDelay.ContainsKey("note") ? lastDelay["note"] : "");
                                                            item["delay_date"] = lastDelay.ContainsKey("delay_date") ? lastDelay["delay_date"] : "";
                                                            if (lastDelay.ContainsKey("delay_count") && lastDelay["delay_count"] != null) item["delay_count"] = lastDelay["delay_count"];
                                                        }
                                                    }
                                                }
                                            }
                                            catch { }
                                        }
                                    }
                                    finally
                                    {
                                        if (Interlocked.Decrement(ref activeWorkers) == 0) doneEvt.Set();
                                    }
                                });
                            }
                            doneEvt.WaitOne(50000);
                        }
                    }
                }

                string outJson = jss.Serialize(new Dictionary<string, object>
                {
                    { "success", true },
                    { "token", activeTok },
                    { "count", allShipments.Count },
                    { "tabCounts", tabCounts },
                    { "shipments", allShipments },
                    { "extraShipments", extraShipments }
                });
                SendResponse(stream, "200 OK", "application/json; charset=utf-8", outJson);
            }
            catch (Exception ex)
            {
                SendJsonError(stream, ex.Message);
            }
        }

        private static string HttpGetString(string url)
        {
            HttpWebRequest req = (HttpWebRequest)WebRequest.Create(url);
            req.Proxy = null;
            req.KeepAlive = true;
            req.AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate;
            req.ServicePoint.Expect100Continue = false;
            req.ServicePoint.UseNagleAlgorithm = false;
            req.Method = "GET";
            req.Accept = "application/json";
            req.UserAgent = "SenderShippingPro/6.0";
            req.Timeout = 20000;
            req.ReadWriteTimeout = 20000;
            using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
            using (StreamReader sr = new StreamReader(resp.GetResponseStream(), Utf8NoBom))
            {
                return sr.ReadToEnd();
            }
        }

        private static void SendJsonError(NetworkStream stream, string message)
        {
            JavaScriptSerializer jss = new JavaScriptSerializer();
            string payload = jss.Serialize(new Dictionary<string, object>
            {
                { "success", false },
                { "error", message }
            });
            SendResponse(stream, "200 OK", "application/json; charset=utf-8", payload);
        }

        private static void SendResponse(NetworkStream stream, string status, string contentType, string content)
        {
            byte[] bodyBytes = Utf8NoBom.GetBytes(content ?? "");
            SendRawResponse(stream, status, contentType, bodyBytes);
        }

        private static void AppendSecurityAndCorsHeaders(StringBuilder sb)
        {
            sb.Append("X-Content-Type-Options: nosniff\r\n");
            sb.Append("X-Frame-Options: SAMEORIGIN\r\n");
            if (!string.IsNullOrEmpty(CurrentRequestOrigin) && LoopbackOriginRegex.IsMatch(CurrentRequestOrigin))
            {
                sb.Append("Access-Control-Allow-Origin: ").Append(CurrentRequestOrigin).Append("\r\n");
                sb.Append("Access-Control-Allow-Credentials: true\r\n");
                sb.Append("Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n");
                sb.Append("Access-Control-Allow-Headers: Content-Type, X-Auth-Token\r\n");
                sb.Append("Vary: Origin\r\n");
            }
        }

        private static void SendRawResponse(NetworkStream stream, string status, string contentType, byte[] bodyBytes)
        {
            StringBuilder sb = new StringBuilder();
            sb.Append("HTTP/1.1 ").Append(status).Append("\r\n");
            sb.Append("Content-Type: ").Append(contentType).Append("\r\n");
            sb.Append("Content-Length: ").Append(bodyBytes.Length).Append("\r\n");
            AppendSecurityAndCorsHeaders(sb);
            if (CurrentExtraResponseHeaders != null)
            {
                for (int i = 0; i < CurrentExtraResponseHeaders.Count; i++)
                {
                    sb.Append(CurrentExtraResponseHeaders[i]).Append("\r\n");
                }
                CurrentExtraResponseHeaders = null;
            }
            sb.Append("Cache-Control: no-cache, no-store, must-revalidate\r\n");
            sb.Append("Connection: close\r\n\r\n");

            byte[] headerBytes = Encoding.ASCII.GetBytes(sb.ToString());
            if (bodyBytes.Length == 0)
            {
                stream.Write(headerBytes, 0, headerBytes.Length);
            }
            else if (bodyBytes.Length <= 262144)
            {
                byte[] packet = new byte[headerBytes.Length + bodyBytes.Length];
                Buffer.BlockCopy(headerBytes, 0, packet, 0, headerBytes.Length);
                Buffer.BlockCopy(bodyBytes, 0, packet, headerBytes.Length, bodyBytes.Length);
                stream.Write(packet, 0, packet.Length);
            }
            else
            {
                stream.Write(headerBytes, 0, headerBytes.Length);
                stream.Write(bodyBytes, 0, bodyBytes.Length);
            }
            stream.Flush();
        }
    }
}
