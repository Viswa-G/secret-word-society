import { createContext, useContext, useState, useEffect, useRef, useLayoutEffect } from "react";
import {
  Users,
  Globe,
  Pencil,
  ChevronRight,
  Play,
  Crown,
  Share2,
  Lightbulb,
  AlarmClock,
  X,
  Plus,
  Minus,
  Box,
  Zap,
  Vote,
  Target,
  Sparkles,
  Volume2,
  VolumeX,
  History,
  Menu,
  ChevronUp,
  ChevronDown,
  Repeat,
  Radio,
  Handshake,
  Flashlight,
  MicOff,
  Snowflake,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useGame } from "@/lib/game-store";
import { toast } from "sonner";
import { sounds } from "@/lib/sounds";
import { TimerModal } from "@/components/game/TimerModal";
import { formatDuration } from "@/lib/utils";
import { getSnowEnabled, setSnowEnabled } from "@/components/SnowOverlay";

type Sheet = null | "players" | "categories" | "imposters" | "timer" | "menu" | "roles" | "sound";

const SheetClosingContext = createContext(false);

const AVATARS = [
  "🐱",
  "🐶",
  "🦊",
  "🦁",
  "🐯",
  "🐼",
  "🐨",
  "🐸",
  "🐰",
  "🐵",
  "🐣",
  "🦄",
  "🐙",
  "🦖",
  "🦈",
  "🦘",
  "🦥",
];

export function Lobby() {
  const g = useGame();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [isClosingSheet, setIsClosingSheet] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const openSheet = (next: Sheet) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsClosingSheet(false);
    setSheet(next);
  };

  const closeSheet = () => {
    if (isClosingSheet) return;
    setIsClosingSheet(true);
    closeTimerRef.current = window.setTimeout(() => {
      setSheet(null);
      setIsClosingSheet(false);
      closeTimerRef.current = null;
    }, 260);
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editName, setEditName] = useState(g.localPlayer.name);
  const [soundVolume, setSoundVolume] = useState(() => sounds.getVolume());

  // Auto-connect if gameMode is online and roomId is present
  useEffect(() => {
    if (g.gameMode === "online" && g.roomId) {
      g.initializeOnline(g.roomId);
    }
  }, []);

  const isOnline = g.gameMode === "online";

  // Who is the host?
  const me = isOnline ? g.onlinePlayers.find((p) => p.id === g.localPlayer.id) : null;
  const isHost = isOnline ? (me ? me.isHost : false) : true;

  // Connected active players count (exclude spectators / benched)
  const activePlayersCount = isOnline
    ? g.onlinePlayers.filter((p) => p.connected && !p.spectator).length
    : g.players.filter((p) => !g.inactivePlayers.includes(p)).length;

  const canStart = isOnline
    ? isHost && activePlayersCount >= 3 && g.categories.length >= 1
    : activePlayersCount >= 3 && g.categories.length >= 1;

  const onStart = () => {
    if (activePlayersCount < 3) {
      return toast.error(
        isOnline ? "Need at least 3 players to start" : "Need at least 3 active players",
      );
    }
    if (g.categories.length < 1) return toast.error("Select at least 1 category");
    g.startGame();
  };

  const toggleMode = (mode: "classic" | "online") => {
    if (mode === "classic") {
      g.setGameMode("classic");
    } else {
      // Connect to online mode
      const newRoom = crypto.randomUUID();
      g.initializeOnline(newRoom);
      toast.success("Online Lobby created!");
    }
  };

  const cycleAvatar = () => {
    const idx = AVATARS.indexOf(g.localPlayer.avatar);
    const nextIdx = (idx + 1) % AVATARS.length;
    g.updateLocalIdentity(g.localPlayer.name, AVATARS[nextIdx]);
  };

  const saveName = () => {
    const clean = editName.trim();
    if (!clean) return setIsEditingName(false);
    g.updateLocalIdentity(clean, g.localPlayer.avatar);
    setIsEditingName(false);
  };

  const copyInviteLink = () => {
    if (!g.roomId) return;
    const url = `${window.location.origin}/?room=${g.roomId}`;
    const fallbackCopy = () => {
      try {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) {
          toast.success("Invite link copied to clipboard!");
        } else {
          toast.error("Failed to copy link");
        }
      } catch {
        toast.error("Failed to copy link");
      }
    };

    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => toast.success("Invite link copied to clipboard!"))
        .catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  };

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-md px-4 pt-4">
        {/* Header Bar with Sound, Centered Logo & Hamburger Menu */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center pt-2">
          {/* Left Sound Volume Button */}
          <div className="flex items-center justify-start">
            <button
              type="button"
              onClick={() => {
                sounds.playTap();
                openSheet("sound");
              }}
              className="text-muted-foreground/80 hover:text-foreground flex items-center justify-center p-2 rounded-2xl hover:bg-secondary/60 active:scale-95 transition cursor-pointer"
              aria-label="Sound volume"
              title={`Sound: ${soundVolume}%`}
            >
              {soundVolume === 0 ? (
                <VolumeX className="h-6 w-6 text-destructive" strokeWidth={2.4} />
              ) : (
                <Volume2 className="h-6 w-6 text-foreground" strokeWidth={2.4} />
              )}
            </button>
          </div>

          {/* Game Logo Badge (matches in-game header) */}
          <div className="flex items-center justify-center">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-lime card-shadow select-none">
              <div className="text-center font-display font-extrabold leading-none text-foreground">
                <div className="text-[10px]">IMPOSTER</div>
                <div className="text-lg">WHO?</div>
              </div>
            </div>
          </div>

          {/* Right Hamburger Menu Button */}
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => {
                sounds.playTap();
                openSheet("menu");
              }}
              className="text-muted-foreground/80 hover:text-foreground flex items-center justify-center p-2 rounded-2xl hover:bg-secondary/60 active:scale-95 transition cursor-pointer"
              aria-label="Open menu"
              title="Menu"
            >
              <Menu className="h-7 w-7 text-foreground" strokeWidth={2.4} />
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {/* Player Profile Setup (Online Mode only) */}
          {isOnline && (
            <div className="rounded-2xl bg-card p-4 card-shadow flex items-center justify-between border-2 border-dashed border-primary/20">
              <div className="flex items-center gap-3">
                <button
                  onClick={cycleAvatar}
                  className="h-14 w-14 rounded-full bg-secondary flex items-center justify-center text-3xl hover:scale-105 active:scale-95 transition"
                  title="Tap to change avatar"
                >
                  {g.localPlayer.avatar}
                </button>
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground tracking-wider">
                    YOUR IDENTITY (TAP NAME TO EDIT)
                  </p>
                  {isEditingName ? (
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onBlur={saveName}
                      onKeyDown={(e) => e.key === "Enter" && saveName()}
                      className="font-display text-lg font-bold bg-transparent border-b-2 border-primary outline-none py-0.5 max-w-45 text-foreground"
                      autoFocus
                    />
                  ) : (
                    <button
                      onClick={() => {
                        setEditName(g.localPlayer.name);
                        setIsEditingName(true);
                      }}
                      className="font-display text-lg font-bold flex items-center gap-1.5 text-foreground hover:text-primary transition text-left"
                    >
                      {g.localPlayer.name} <Pencil className="h-4 w-4 text-muted-foreground/60" />
                    </button>
                  )}
                </div>
              </div>
              <div className="text-[10px] bg-secondary font-extrabold px-2.5 py-1 rounded-full text-foreground/70 uppercase">
                You
              </div>
            </div>
          )}

          {/* Compact Game Mode Switcher */}
          <div className="rounded-2xl bg-card p-1.5 card-shadow grid grid-cols-2 gap-1.5">
            <ModeBtn
              active={g.gameMode === "classic"}
              onClick={() => toggleMode("classic")}
              icon={<Users className="h-4.5 w-4.5" />}
              label="Pass & Play"
            />
            <ModeBtn
              active={g.gameMode === "online"}
              onClick={() => toggleMode("online")}
              icon={<Globe className="h-4.5 w-4.5" />}
              label="Online"
            />
          </div>

          {/* Invite Link Row */}
          {isOnline && g.roomId && (
            <div className="rounded-2xl bg-card p-4 card-shadow border-2 border-yellow/50">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="mb-0.5 flex items-center gap-1.5 text-sm font-bold tracking-wider text-foreground/70">
                    <Globe className="h-4.5 w-4.5 text-pink animate-pulse" /> INVITE LINK
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Players join instantly upon clicking this link!
                  </p>
                </div>
                <button
                  onClick={copyInviteLink}
                  className="rounded-xl bg-yellow px-4.5 py-2.5 font-display text-sm font-extrabold text-foreground/90 flex items-center gap-1.5 btn-3d shrink-0"
                >
                  <Share2 className="h-4 w-4" /> COPY LINK
                </button>
              </div>
            </div>
          )}

          {/* Players */}
          {isOnline ? (
            <SheetRow icon="✋" title="PLAYERS" onClick={() => openSheet("players")}>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {g.onlinePlayers.map((p) => {
                  const isMe = p.id === g.localPlayer.id;
                  return (
                    <Chip key={p.id}>
                      <span className="text-base">{p.avatar}</span>
                      <span
                        className={`font-bold ${p.connected ? "text-foreground/90" : "text-muted-foreground/50 line-through"} flex items-center gap-1`}
                      >
                        {p.name}
                        {isMe && (
                          <span className="text-[10px] text-pink font-extrabold">(YOU)</span>
                        )}
                        {p.isHost && <Crown className="h-3 w-3 text-yellow fill-yellow shrink-0" />}
                        {p.spectator && (
                          <span className="text-[10px] font-extrabold text-muted-foreground/60">
                            (SPEC)
                          </span>
                        )}
                        {!p.connected && (
                          <span className="text-[10px] font-extrabold text-destructive/80">
                            (OFF)
                          </span>
                        )}
                      </span>
                    </Chip>
                  );
                })}
              </div>
            </SheetRow>
          ) : (
            <div className="rounded-2xl bg-card p-4 card-shadow">
              <button
                type="button"
                onClick={() => {
                  sounds.playTap();
                  openSheet("players");
                }}
                className="w-full flex items-center justify-between gap-2 text-left cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-pink/40 rounded-lg"
              >
                <div className="flex items-center gap-2 font-display text-xs font-extrabold tracking-wider text-foreground/75 uppercase">
                  <span className="text-base">✋</span> PLAYERS{" "}
                  <span className="text-[11px] font-bold text-muted-foreground">
                    ({activePlayersCount}/{g.players.length})
                  </span>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
              </button>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {(() => {
                  let activeSeat = 0;
                  return g.players.map((p, i) => {
                    const isActive = !g.inactivePlayers.includes(p);
                    if (isActive) activeSeat++;
                    return (
                      <button
                        key={`${p}-${i}`}
                        type="button"
                        onClick={() => {
                          if (isActive && activePlayersCount <= 3) {
                            toast.info("Need at least 3 active players");
                            return;
                          }
                          sounds.playTap();
                          g.togglePlayerActive(p);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border transition active:scale-95 cursor-pointer outline-none ${
                          isActive
                            ? "bg-secondary/80 border-border text-foreground shadow-2xs"
                            : "bg-secondary/30 border-border/40 text-muted-foreground opacity-45 hover:opacity-70"
                        }`}
                      >
                        {isActive && (
                          <span className="text-[10px] font-black text-muted-foreground">
                            #{activeSeat}
                          </span>
                        )}
                        <span>{p}</span>
                      </button>
                    );
                  });
                })()}
              </div>
            </div>
          )}

          {/* Imposters (1-tap pills + sheet) */}
          {(() => {
            const maxImposters = Math.max(1, Math.floor((activePlayersCount - 1) / 3) + 1);
            const impOptions = Array.from({ length: maxImposters }, (_, i) => i + 1);
            return (
              <div className="rounded-2xl bg-card p-4 card-shadow">
                <button
                  type="button"
                  onClick={() => {
                    if (isOnline && !isHost) {
                      toast.info("Only the Host can edit imposter count");
                      return;
                    }
                    sounds.playTap();
                    openSheet("imposters");
                  }}
                  className="w-full flex items-center justify-between gap-2 text-left cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-pink/40 rounded-lg"
                >
                  <div className="flex items-center gap-2 font-display text-xs font-extrabold tracking-wider text-foreground/75 uppercase">
                    <span className="text-base">🥷</span> IMPOSTERS
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
                </button>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {impOptions.map((n) => {
                    const sel = g.imposterCount === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          if (isOnline && !isHost) {
                            toast.info("Only the Host can edit imposter count");
                            return;
                          }
                          sounds.playTap();
                          g.setImposterCount(n);
                        }}
                        className={`rounded-full px-3 py-1 text-xs font-bold border transition active:scale-95 cursor-pointer outline-none ${
                          sel
                            ? "bg-foreground text-background border-foreground shadow-2xs"
                            : "bg-secondary/50 border-border/60 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {n} Imposter{n > 1 ? "s" : ""}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Special Roles Section */}
          {(() => {
            const roleItems = [
              {
                key: "guardian_angel",
                emoji: "👼",
                label: "Guardian Angel",
                enabled: g.guardianAngelEnabled,
                toggle: () => g.setGuardianAngelEnabled(!g.guardianAngelEnabled),
              },
              {
                key: "initiator",
                emoji: "⚡",
                label: "Initiator",
                enabled: g.initiatorEnabled,
                toggle: () => g.setInitiatorEnabled(!g.initiatorEnabled),
              },
              {
                key: "extra_voter",
                emoji: "🗳️",
                label: "Extra Voter",
                enabled: g.extraVoterEnabled,
                toggle: () => g.setExtraVoterEnabled(!g.extraVoterEnabled),
              },
              {
                key: "bounty_hunter",
                emoji: "🎯",
                label: "Bounty Hunter",
                enabled: g.bountyHunterEnabled,
                toggle: () => g.setBountyHunterEnabled(!g.bountyHunterEnabled),
              },
              {
                key: "echo",
                emoji: "🔁",
                label: "Echo",
                enabled: g.echoEnabled,
                toggle: () => g.setEchoEnabled(!g.echoEnabled),
              },
              {
                key: "jammer",
                emoji: "📡",
                label: "Jammer",
                enabled: g.jammerEnabled,
                toggle: () => g.setJammerEnabled(!g.jammerEnabled),
              },
              {
                key: "interrogator",
                emoji: "⭐",
                label: "Sheriff",
                enabled: g.interrogatorEnabled,
                toggle: () => g.setInterrogatorEnabled(!g.interrogatorEnabled),
              },
              {
                key: "silencer",
                emoji: "🤐",
                label: "Censor",
                enabled: g.silencerEnabled,
                toggle: () => g.setSilencerEnabled(!g.silencerEnabled),
              },
              {
                key: "alliance",
                emoji: "🤝",
                label: "Alliance",
                enabled: g.imposterAllianceEnabled,
                toggle: () => g.setImposterAllianceEnabled(!g.imposterAllianceEnabled),
              },
            ];
            const activeCount = roleItems.filter((r) => r.enabled).length;

            return (
              <div className="rounded-2xl bg-card p-4 card-shadow">
                <button
                  type="button"
                  onClick={() => {
                    sounds.playTap();
                    openSheet("roles");
                  }}
                  className="w-full flex items-center justify-between gap-2 text-left cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-pink/40 rounded-lg"
                >
                  <div className="flex items-center gap-2 font-display text-xs font-extrabold tracking-wider text-foreground/75 uppercase">
                    <Sparkles className="h-4 w-4 text-pink shrink-0" /> SPECIAL ROLES{" "}
                    <span className="text-[11px] font-bold text-muted-foreground">
                      ({activeCount}/{roleItems.length})
                    </span>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
                </button>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {roleItems.map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => {
                        if (isOnline && !isHost) {
                          toast.info("Only the Host can change this option");
                          return;
                        }
                        sounds.playTap();
                        r.toggle();
                      }}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold border transition active:scale-95 cursor-pointer outline-none ${
                        r.enabled
                          ? "bg-pink/12 border-pink/40 text-foreground shadow-2xs"
                          : "bg-secondary/30 border-border/40 text-muted-foreground opacity-45 hover:opacity-70"
                      }`}
                    >
                      <span>{r.emoji}</span>
                      <span>{r.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Categories */}
          <SheetRow
            icon="🐔"
            title="CATEGORIES"
            onClick={() => {
              if (isOnline && !isHost) {
                toast.info("Only the Host can edit categories");
                return;
              }
              sounds.playTap();
              openSheet("categories");
            }}
          >
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {g.categories.map((cid) => {
                const categoriesList = isOnline
                  ? g.onlineCustomCategories.length > 0
                    ? g.onlineCustomCategories
                    : g.customCategories
                  : g.customCategories;
                const c = categoriesList.find((x) => x.id === cid);
                if (!c) return null;
                return (
                  <Chip key={cid}>
                    <span>{c.emoji}</span>
                    <span className="font-bold text-foreground/90">{c.name}</span>
                  </Chip>
                );
              })}
            </div>
          </SheetRow>

          {/* Imposter Hint */}
          <ToggleRow
            icon={<Lightbulb className="h-5 w-5 text-yellow" />}
            title="IMPOSTER HINT"
            subtitle="Give imposters a hint about the word to help them blend in better."
            checked={g.imposterHintEnabled}
            onChange={(b) => {
              if (isOnline && !isHost) {
                toast.info("Only the Host can change this option");
                return;
              }
              g.setImposterHintEnabled(b);
            }}
          />

          {/* Discussion Timer */}
          <ToggleRow
            icon={<AlarmClock className="h-5 w-5 text-destructive" />}
            title="DISCUSSION TIMER"
            subtitle={
              g.timeLimitEnabled
                ? `${formatDuration(g.timeLimitDuration)} discussion timer`
                : "Disabled"
            }
            checked={g.timeLimitEnabled}
            onChange={(b) => {
              if (isOnline && !isHost) {
                toast.info("Only the Host can change this option");
                return;
              }
              sounds.playTap();
              g.setTimeLimitEnabled(b);
            }}
          >
            {g.timeLimitEnabled && (
              <div className="space-y-2 pt-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold text-muted-foreground uppercase tracking-wider block">
                    Quick Timing:
                  </span>
                  <span className="text-xs font-black text-pink bg-pink/10 border border-pink/30 px-2.5 py-0.5 rounded-full">
                    ⏱️ {formatDuration(g.timeLimitDuration)}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { label: "5 min", secs: 300 },
                    { label: "10 min", secs: 600 },
                    { label: "15 min", secs: 900 },
                  ].map((preset) => {
                    const isSelected = g.timeLimitDuration === preset.secs;
                    return (
                      <button
                        key={preset.secs}
                        type="button"
                        onClick={() => {
                          if (isOnline && !isHost) {
                            toast.info("Only the Host can change this option");
                            return;
                          }
                          sounds.playTap();
                          g.setTimeLimitDuration(preset.secs);
                        }}
                        className={`py-2 px-1 rounded-xl text-xs font-extrabold transition active:scale-95 cursor-pointer text-center ${
                          isSelected
                            ? "bg-pink text-white card-shadow scale-102"
                            : "bg-secondary text-foreground/80 hover:bg-secondary/80 border border-border"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      if (isOnline && !isHost) {
                        toast.info("Only the Host can change this option");
                        return;
                      }
                      sounds.playTap();
                      openSheet("timer");
                    }}
                    className={`py-2 px-1 rounded-xl text-xs font-extrabold transition active:scale-95 cursor-pointer text-center flex items-center justify-center gap-1 ${
                      ![300, 600, 900].includes(g.timeLimitDuration)
                        ? "bg-pink text-white card-shadow scale-102"
                        : "bg-secondary text-foreground/80 hover:bg-secondary/80 border border-border"
                    }`}
                  >
                    Custom
                  </button>
                </div>
              </div>
            )}
          </ToggleRow>
        </div>
      </div>

      {/* Sticky Start / Waiting Bar */}
      <div className="sticky bottom-0 left-0 right-0 mt-6">
        <div className="mx-auto max-w-md px-4 pb-4 pt-3 bg-linear-to-t from-background via-background/95 to-transparent">
          {isOnline && !isHost ? (
            <div className="rounded-2xl bg-secondary/80 py-4.5 font-display text-base font-bold text-center text-muted-foreground card-shadow animate-pulse">
              🎮 WAITING FOR HOST TO START GAME
            </div>
          ) : (
            <button
              onClick={onStart}
              disabled={!canStart}
              className="w-full rounded-2xl bg-lime py-4 font-display text-xl font-extrabold text-foreground/90 flex items-center justify-center gap-2 btn-3d disabled:opacity-60"
            >
              <Play className="h-6 w-6 fill-current" /> START GAME
            </button>
          )}
        </div>
      </div>

      <SheetClosingContext.Provider value={isClosingSheet}>
        {sheet === "menu" && <MenuSheet onClose={closeSheet} />}
        {sheet === "sound" && (
          <SoundSheet
            volume={soundVolume}
            onChange={(nextVol) => {
              const snapped = sounds.setVolume(nextVol);
              setSoundVolume(snapped);
              if (snapped > 0) sounds.playTap();
            }}
            onClose={closeSheet}
          />
        )}
        {sheet === "players" && (
          <PlayersSheet onClose={closeSheet} isOnline={isOnline} isHost={isHost} />
        )}
        {sheet === "categories" && <CategoriesSheet onClose={closeSheet} />}
        {sheet === "imposters" && <ImpostersSheet onClose={closeSheet} />}
        {sheet === "roles" && (
          <RolesSheet onClose={closeSheet} isOnline={isOnline} isHost={isHost} />
        )}
      </SheetClosingContext.Provider>
      {sheet === "timer" && (
        <TimerModal
          onClose={() => setSheet(null)}
          initialDuration={g.timeLimitDuration}
          initialEnabled={g.timeLimitEnabled}
          onSave={(duration, enabled) => {
            g.setTimeLimitDuration(duration);
            g.setTimeLimitEnabled(enabled);
            toast.success(
              enabled
                ? `Discussion timer set to ${formatDuration(duration)}`
                : "Discussion timer disabled",
            );
          }}
        />
      )}
    </div>
  );
}

function SheetRow({
  icon,
  title,
  children,
  onClick,
}: {
  icon: string;
  title: string;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left rounded-2xl bg-card p-4 card-shadow active:scale-[0.99] transition"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="mb-1 flex items-center gap-2 font-display text-xs font-extrabold tracking-wider text-foreground/75 uppercase">
            <span className="text-base">{icon}</span> {title}
          </div>
          {children}
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground mt-0.5" />
      </div>
    </button>
  );
}

function ToggleRow({
  icon,
  title,
  subtitle,
  checked,
  onChange,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-card p-4 card-shadow">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <div className="mb-1 flex items-center gap-2 font-display text-xs font-extrabold tracking-wider text-foreground/75 uppercase">
            {icon} {title}
          </div>
          <p className="text-xs font-medium text-muted-foreground leading-relaxed">{subtitle}</p>
        </div>
        <button
          onClick={() => onChange(!checked)}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${checked ? "bg-pink" : "bg-muted-foreground/30"}`}
          role="switch"
          aria-checked={checked}
        >
          <span
            className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? "left-6" : "left-1"}`}
          />
        </button>
      </div>
      {children && <div className="mt-3 pt-3 border-t border-border/60">{children}</div>}
    </div>
  );
}

function ModeBtn({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center justify-center gap-2 rounded-xl py-2.5 font-display text-sm font-extrabold transition flex-1 cursor-pointer ${
        active
          ? "bg-foreground text-background shadow-2xs"
          : "bg-transparent text-foreground/75 hover:bg-secondary/60"
      }`}
    >
      {icon} {label}
    </button>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary/80 border border-border px-3 py-1 text-xs font-bold text-foreground shadow-2xs">
      {children}
    </span>
  );
}

function BottomSheet({
  children,
  onClose,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  onClose: () => void;
  title: string;
  subtitle?: string;
}) {
  const isClosing = useContext(SheetClosingContext);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col justify-end bg-black/50 ${
        isClosing
          ? "animate-out fade-out duration-250 ease-in fill-mode-forwards"
          : "animate-in fade-in duration-300 ease-out"
      }`}
      onClick={onClose}
    >
      <div
        className={`mx-auto w-full max-w-md rounded-t-3xl bg-card p-5 pb-6 max-h-[85vh] overflow-y-auto ${
          isClosing
            ? "animate-out slide-out-to-bottom duration-250 ease-in fill-mode-forwards"
            : "animate-in slide-in-from-bottom duration-300 ease-out"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-muted" />
        <h2 className="text-center font-display text-xl font-extrabold">{title}</h2>
        {subtitle && <p className="mt-1 text-center text-sm text-muted-foreground">{subtitle}</p>}
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

function PlayersSheet({
  onClose,
  isOnline,
  isHost,
}: {
  onClose: () => void;
  isOnline: boolean;
  isHost: boolean;
}) {
  const g = useGame();
  const [name, setName] = useState("");
  const [rowIds, setRowIds] = useState<string[]>(() =>
    g.players.map((_, idx) => `p-row-${idx}-${Math.random().toString(36).slice(2, 6)}`),
  );
  const [lastMovedId, setLastMovedId] = useState<string | null>(null);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const prevTopsRef = useRef<Record<string, number> | null>(null);

  const add = () => {
    if (!name.trim()) return;
    if (g.players.length >= 20) return toast.error("Max 20 players");
    g.addPlayer(name);
    setRowIds((prev) => [...prev, `p-row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`]);
    setName("");
  };

  const handleMove = (from: number, to: number) => {
    if (to < 0 || to >= g.players.length) return;
    // Capture current Y positions before DOM reorder (FLIP: First)
    const tops: Record<string, number> = {};
    for (const id of rowIds) {
      const el = rowRefs.current[id];
      if (el) tops[id] = el.getBoundingClientRect().top;
    }
    prevTopsRef.current = tops;

    const movedId = rowIds[from];
    setLastMovedId(movedId);
    setRowIds((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    sounds.playTap();
    g.movePlayer(from, to);
  };

  const handleRemove = (idx: number) => {
    setRowIds((prev) => prev.filter((_, i) => i !== idx));
    g.removePlayer(idx);
  };

  useLayoutEffect(() => {
    const prevTops = prevTopsRef.current;
    if (!prevTops) return;
    prevTopsRef.current = null;

    for (const id of rowIds) {
      const el = rowRefs.current[id];
      if (!el || prevTops[id] === undefined) continue;
      const newTop = el.getBoundingClientRect().top;
      const deltaY = prevTops[id] - newTop;
      if (deltaY !== 0) {
        el.style.transition = "none";
        el.style.transform = `translateY(${deltaY}px)`;
        el.getBoundingClientRect(); // force reflow
        el.style.transition = "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)";
        el.style.transform = "translateY(0)";
      }
    }
  }, [rowIds]);

  useEffect(() => {
    if (!lastMovedId) return;
    const t = setTimeout(() => setLastMovedId(null), 400);
    return () => clearTimeout(t);
  }, [lastMovedId]);

  if (isOnline) {
    return (
      <BottomSheet
        title="CONNECTED PLAYERS"
        subtitle={`${g.onlinePlayers.length} in lobby • Players join via link`}
        onClose={onClose}
      >
        <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
          {g.onlinePlayers.map((p) => {
            const isMe = p.id === g.localPlayer.id;
            return (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-full bg-background px-5 py-3.5 card-shadow border border-border"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{p.avatar}</span>
                  <span
                    className={`font-bold ${p.connected ? "text-foreground" : "text-muted-foreground/50 line-through"} flex items-center gap-1.5`}
                  >
                    {p.name}
                    {isMe && <span className="text-xs text-pink font-extrabold">(YOU)</span>}
                    {p.isHost && <Crown className="h-3.5 w-3.5 text-yellow fill-yellow shrink-0" />}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {p.spectator && (
                    <span className="text-[10px] bg-secondary text-muted-foreground font-extrabold px-2 py-0.5 rounded-full uppercase">
                      Spectator
                    </span>
                  )}
                  {p.connected ? (
                    <span className="h-2 w-2 rounded-full bg-lime" />
                  ) : (
                    <span className="text-[10px] text-destructive font-bold uppercase">
                      Offline
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <button
          onClick={onClose}
          className="mt-5 w-full rounded-2xl bg-foreground py-4 font-display font-extrabold text-background"
        >
          CLOSE
        </button>
      </BottomSheet>
    );
  }

  // Classic Player Sheet (with circle seating re-order & active toggle)
  const activeCount = g.players.filter((p) => !g.inactivePlayers.includes(p)).length;
  return (
    <BottomSheet
      title="SEATING ORDER & PLAYERS"
      subtitle="Arrange circle order or tap status to sit a player out"
      onClose={onClose}
    >
      <div className="space-y-2 max-h-[45vh] overflow-y-auto pr-1">
        {g.players.map((p, i) => {
          const isActive = !g.inactivePlayers.includes(p);
          const rowId = rowIds[i] || `fallback-${i}`;
          const isJustMoved = lastMovedId === rowId;
          return (
            <div
              key={rowId}
              ref={(el) => {
                rowRefs.current[rowId] = el;
              }}
              className="flex items-center gap-1.5"
            >
              <div
                className={`flex-1 flex items-center gap-2 rounded-2xl bg-background px-3.5 py-2.5 card-shadow border transition-colors ${
                  isJustMoved ? "border-pink/60 bg-pink/5" : "border-border/70"
                } ${isActive ? "" : "opacity-50"}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (isActive && activeCount <= 3) {
                      toast.info("Need at least 3 active players");
                      return;
                    }
                    sounds.playTap();
                    g.togglePlayerActive(p);
                  }}
                  className={`h-6 px-2 rounded-lg flex items-center justify-center text-[10px] font-black shrink-0 transition cursor-pointer ${
                    isActive
                      ? "bg-lime/30 text-foreground border border-lime/50"
                      : "bg-secondary text-muted-foreground border border-border"
                  }`}
                  title={isActive ? "Tap to sit out" : "Tap to activate"}
                >
                  {isActive ? `#${i + 1}` : "OUT"}
                </button>
                <Pencil className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                <input
                  value={p}
                  onChange={(e) => g.updatePlayer(i, e.target.value)}
                  className="flex-1 bg-transparent font-bold outline-none text-sm text-foreground min-w-0"
                />
              </div>

              {/* Reorder Buttons */}
              <div className="flex items-center gap-0.5 bg-secondary/80 rounded-xl p-0.5 border border-border/60">
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => handleMove(i, i - 1)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-20 active:scale-95 transition cursor-pointer"
                  title="Move up"
                  aria-label="Move up"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={i === g.players.length - 1}
                  onClick={() => handleMove(i, i + 1)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground disabled:opacity-20 active:scale-95 transition cursor-pointer"
                  title="Move down"
                  aria-label="Move down"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>

              <button
                onClick={() => handleRemove(i)}
                className="text-pink p-1.5 hover:bg-pink/10 rounded-xl transition cursor-pointer"
                aria-label="Remove"
                title="Remove player"
              >
                <X className="h-5 w-5" strokeWidth={2.5} />
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-2xl border-2 border-yellow bg-background p-1 pl-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="Add player name"
          className="flex-1 bg-transparent py-3 outline-none font-bold text-sm"
        />
        <button
          onClick={add}
          className="grid h-10 w-12 place-items-center rounded-xl bg-yellow btn-3d"
        >
          <Plus className="h-5 w-5" strokeWidth={3} />
        </button>
      </div>

      <button
        onClick={onClose}
        className="mt-4 w-full rounded-2xl bg-foreground py-4 font-display font-extrabold text-background cursor-pointer"
      >
        CONFIRM SEATING ORDER
      </button>
    </BottomSheet>
  );
}

function CategoriesSheet({ onClose }: { onClose: () => void }) {
  const g = useGame();
  const availableCategories =
    g.gameMode === "online" && g.onlineCustomCategories.length > 0
      ? g.onlineCustomCategories
      : g.customCategories;
  return (
    <BottomSheet
      title="SELECT CATEGORIES"
      subtitle="Choose one or more categories for the game."
      onClose={onClose}
    >
      <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
        {availableCategories.map((c) => {
          const selected = g.categories.includes(c.id);
          return (
            <button
              key={c.id}
              onClick={() => g.toggleCategory(c.id)}
              className={`w-full flex items-center gap-3 rounded-2xl px-4 py-3.5 card-shadow transition ${
                selected ? "bg-yellow" : "bg-card"
              }`}
            >
              <span className="text-xl">{c.emoji}</span>
              <span className="flex-1 text-left font-bold">{c.name}</span>
              {selected && <span className="font-bold">✓</span>}
            </button>
          );
        })}
      </div>
      <button
        onClick={onClose}
        className="mt-4 w-full rounded-2xl bg-foreground py-4 font-display font-extrabold text-background"
      >
        CONFIRM
      </button>
    </BottomSheet>
  );
}

function ImpostersSheet({ onClose }: { onClose: () => void }) {
  const g = useGame();
  const playerCount =
    g.gameMode === "online"
      ? g.onlinePlayers.filter((p) => p.connected && !p.spectator).length
      : g.players.filter((p) => !g.inactivePlayers.includes(p)).length;

  const max = Math.max(1, Math.floor((playerCount - 1) / 3) + 1);
  const options = Array.from({ length: max }, (_, i) => i + 1);
  return (
    <BottomSheet
      title="SELECT IMPOSTER COUNT"
      subtitle={`With ${playerCount} players, you can have up to ${max} imposter${max > 1 ? "s" : ""}.`}
      onClose={onClose}
    >
      <div className="space-y-2">
        {options.map((n) => {
          const sel = g.imposterCount === n;
          return (
            <button
              key={n}
              onClick={() => g.setImposterCount(n)}
              className={`w-full flex items-center rounded-2xl px-5 py-4 card-shadow ${sel ? "bg-yellow" : "bg-card"}`}
            >
              <span className="flex-1 text-left font-bold">
                {n} Imposter{n > 1 ? "s" : ""}
              </span>
              {sel && <span className="font-bold">✓</span>}
            </button>
          );
        })}
      </div>
      <button
        onClick={onClose}
        className="mt-4 w-full rounded-2xl bg-foreground py-4 font-display font-extrabold text-background"
      >
        CONFIRM
      </button>
    </BottomSheet>
  );
}

function RolesSheet({
  onClose,
  isOnline,
  isHost,
}: {
  onClose: () => void;
  isOnline: boolean;
  isHost: boolean;
}) {
  const g = useGame();
  const guardHost = () => {
    if (isOnline && !isHost) {
      toast.info("Only the Host can change this option");
      return false;
    }
    return true;
  };

  return (
    <BottomSheet
      title="SPECIAL ROLES"
      subtitle="Toggle roles and read what each power does."
      onClose={onClose}
    >
      <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
        <ToggleRow
          icon={<span className="text-xl">👼</span>}
          title="GUARDIAN ANGEL 👼"
          subtitle="Crewmate only. Sees an impostor's clue and defends them during discussion so others don't vote them out."
          checked={g.guardianAngelEnabled}
          onChange={(b) => guardHost() && g.setGuardianAngelEnabled(b)}
        />
        <ToggleRow
          icon={<Zap className="h-5 w-5 text-yellow" />}
          title="THE INITIATOR ⚡"
          subtitle="Crewmate or Impostor. Revealed after cards are viewed; chooses which player speaks first."
          checked={g.initiatorEnabled}
          onChange={(b) => guardHost() && g.setInitiatorEnabled(b)}
        />
        <ToggleRow
          icon={<Vote className="h-5 w-5 text-pink" />}
          title="THE EXTRA VOTER 🗳️"
          subtitle="Crewmate or Impostor. Gets 2 votes during voting (same player or different players)."
          checked={g.extraVoterEnabled}
          onChange={(b) => guardHost() && g.setExtraVoterEnabled(b)}
        />
        <ToggleRow
          icon={<Target className="h-5 w-5 text-red-500" />}
          title="BOUNTY HUNTER 🎯"
          subtitle="Crewmate only. Secretly assigned a bounty target to convince everyone to vote out."
          checked={g.bountyHunterEnabled}
          onChange={(b) => guardHost() && g.setBountyHunterEnabled(b)}
        />
        <ToggleRow
          icon={<Repeat className="h-5 w-5 text-emerald-500" />}
          title="THE ECHO 🔁"
          subtitle="Crewmate or Impostor. Can give an extra clue to prove innocence, or force any player to give an immediate second clue."
          checked={g.echoEnabled}
          onChange={(b) => guardHost() && g.setEchoEnabled(b)}
        />
        <ToggleRow
          icon={<Radio className="h-5 w-5 text-cyan-500" />}
          title="THE JAMMER 📡"
          subtitle="Crewmate or Impostor. Can skip giving their own clue, or jam any player to skip their clue this round."
          checked={g.jammerEnabled}
          onChange={(b) => guardHost() && g.setJammerEnabled(b)}
        />
        <ToggleRow
          icon={<Flashlight className="h-5 w-5 text-orange-500" />}
          title="THE SHERIFF ⭐"
          subtitle="Crewmate or Impostor. During the game, can pick 1 player and ask them a Yes/No question about their hint."
          checked={g.interrogatorEnabled}
          onChange={(b) => guardHost() && g.setInterrogatorEnabled(b)}
        />
        <ToggleRow
          icon={<MicOff className="h-5 w-5 text-rose-500" />}
          title="THE CENSOR 🤐"
          subtitle="Crewmate or Impostor. Can pick 1 player during discussion — they cannot speak or defend themselves until voting ends."
          checked={g.silencerEnabled}
          onChange={(b) => guardHost() && g.setSilencerEnabled(b)}
        />
        <ToggleRow
          icon={<Handshake className="h-5 w-5 text-indigo-500" />}
          title="IMPOSTOR ALLIANCE 🤝"
          subtitle="When 3+ impostors are chosen, 2 are secretly connected as partners while others stay rogue. (With 2 impostors, both remain blind for balance.)"
          checked={g.imposterAllianceEnabled}
          onChange={(b) => guardHost() && g.setImposterAllianceEnabled(b)}
        />
      </div>
      <button
        onClick={onClose}
        className="mt-4 w-full rounded-2xl bg-foreground py-4 font-display font-extrabold text-background"
      >
        CONFIRM
      </button>
    </BottomSheet>
  );
}

function MenuSheet({ onClose }: { onClose: () => void }) {
  const [snowOn, setSnowOn] = useState(() => getSnowEnabled());

  const toggleSnow = () => {
    const next = !snowOn;
    setSnowOn(next);
    setSnowEnabled(next);
    sounds.playTap();
  };

  return (
    <BottomSheet title="GAME MENU" onClose={onClose}>
      <div className="space-y-2.5 pb-2">
        {/* Match History */}
        <Link
          to="/history"
          onClick={onClose}
          className="flex items-center justify-between p-3.5 rounded-2xl bg-secondary/50 hover:bg-secondary border border-border/70 active:scale-[0.99] transition group cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-card flex items-center justify-center text-foreground border border-border/80 shadow-xs">
              <History className="h-5 w-5 text-pink" strokeWidth={2.3} />
            </div>
            <div>
              <span className="font-display font-extrabold text-sm text-foreground block">
                Match History
              </span>
              <span className="text-xs text-muted-foreground block">
                View past matches, roles & clues
              </span>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition" />
        </Link>

        {/* Word Box */}
        <Link
          to="/word-box"
          onClick={onClose}
          className="flex items-center justify-between p-3.5 rounded-2xl bg-secondary/50 hover:bg-secondary border border-border/70 active:scale-[0.99] transition group cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-card flex items-center justify-center text-foreground border border-border/80 shadow-xs">
              <Box className="h-5 w-5 text-yellow fill-yellow/20" strokeWidth={2.3} />
            </div>
            <div>
              <span className="font-display font-extrabold text-sm text-foreground block">
                Word Box
              </span>
              <span className="text-xs text-muted-foreground block">
                Manage custom word packs & AI generator
              </span>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition" />
        </Link>

        {/* Snowfall Toggle */}
        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-secondary/50 border border-border/70">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-card flex items-center justify-center text-foreground border border-border/80 shadow-xs">
              <Snowflake
                className={`h-5 w-5 ${snowOn ? "text-sky-500" : "text-muted-foreground"}`}
                strokeWidth={2.3}
              />
            </div>
            <div>
              <span className="font-display font-extrabold text-sm text-foreground block">
                Snowfall
              </span>
              <span className="text-xs text-muted-foreground block">
                {snowOn ? "Winter snow is active" : "Snow effect is off"}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleSnow}
            className={`px-3.5 py-1.5 rounded-xl font-display text-xs font-black uppercase transition active:scale-95 cursor-pointer ${
              snowOn
                ? "bg-lime text-foreground btn-3d"
                : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            {snowOn ? "On" : "Off"}
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-3 w-full rounded-2xl bg-foreground py-3.5 font-display font-extrabold text-background cursor-pointer"
      >
        CLOSE
      </button>
    </BottomSheet>
  );
}

function SoundSheet({
  volume,
  onChange,
  onClose,
}: {
  volume: number;
  onChange: (nextVolume: number) => void;
  onClose: () => void;
}) {
  const lastVolumeRef = useRef(sounds.getLastVolume());
  if (volume > 0) {
    lastVolumeRef.current = volume;
  }

  return (
    <BottomSheet title="SOUND VOLUME" onClose={onClose}>
      <div className="space-y-4 pb-2">
        {/* Current Volume Display */}
        <div className="flex items-center justify-between rounded-2xl bg-secondary/50 border border-border/70 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onChange(volume > 0 ? 0 : lastVolumeRef.current)}
              className="h-11 w-11 rounded-xl bg-card hover:bg-secondary flex items-center justify-center border border-border/80 shadow-xs active:scale-95 transition cursor-pointer"
              aria-label={volume === 0 ? "Unmute audio" : "Mute audio"}
              title={volume === 0 ? "Unmute" : "Mute"}
            >
              {volume === 0 ? (
                <VolumeX className="h-5 w-5 text-destructive" strokeWidth={2.3} />
              ) : (
                <Volume2 className="h-5 w-5 text-foreground" strokeWidth={2.3} />
              )}
            </button>
            <div>
              <span className="font-display font-extrabold text-sm text-foreground block">
                Sound Effects
              </span>
              <span className="text-xs text-muted-foreground block">
                {volume === 0 ? "Audio is muted" : `Volume at ${volume}%`}
              </span>
            </div>
          </div>
          <span className="font-display text-2xl font-black text-foreground tabular-nums">
            {volume}%
          </span>
        </div>

        {/* Range Slider + -10 / +10 Controls */}
        <div className="rounded-2xl bg-secondary/40 border border-border/60 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onChange(Math.max(0, volume - 10))}
              disabled={volume <= 0}
              className="h-10 w-10 shrink-0 rounded-xl bg-card border border-border/80 flex items-center justify-center text-foreground hover:bg-secondary active:scale-95 disabled:opacity-40 transition cursor-pointer"
              aria-label="Decrease volume by 10"
            >
              <Minus className="h-4 w-4" strokeWidth={2.5} />
            </button>

            <input
              type="range"
              min={0}
              max={100}
              step={10}
              value={volume}
              onChange={(e) => onChange(Number(e.target.value))}
              aria-label="Sound volume range"
              className="w-full h-2.5 rounded-full appearance-none cursor-pointer bg-border accent-lime"
            />

            <button
              type="button"
              onClick={() => onChange(Math.min(100, volume + 10))}
              disabled={volume >= 100}
              className="h-10 w-10 shrink-0 rounded-xl bg-card border border-border/80 flex items-center justify-center text-foreground hover:bg-secondary active:scale-95 disabled:opacity-40 transition cursor-pointer"
              aria-label="Increase volume by 10"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
            </button>
          </div>

          <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground px-1">
            <button
              type="button"
              onClick={() => onChange(0)}
              className="hover:text-foreground transition cursor-pointer"
            >
              Mute (0%)
            </button>
            <button
              type="button"
              onClick={() => onChange(100)}
              className="hover:text-foreground transition cursor-pointer"
            >
              Max (100%)
            </button>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-3 w-full rounded-2xl bg-foreground py-3.5 font-display font-extrabold text-background cursor-pointer"
      >
        DONE
      </button>
    </BottomSheet>
  );
}
