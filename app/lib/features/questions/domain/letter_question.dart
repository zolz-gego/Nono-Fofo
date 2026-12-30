import 'dart:math';

import 'package:equatable/equatable.dart';

import '../../letters/domain/coptic_letter.dart';
import 'question.dart';

/// Which side of a letter question is shown, and which is picked: the
/// letter itself, its name, or its sounds (Level 2).
enum LetterSide { letter, name, sound }

/// Which form a shown (or offered) letter takes.
enum LetterForm { capital, small, mixed }

/// A recipe for multiple-choice letter questions, from
/// `assets/content/questions/letter_mcq.json`. The real question is made
/// fresh each time from a level's letters ([LetterQuestion.make]).
class LetterQuestionTemplate extends Question {
  const LetterQuestionTemplate({
    required super.id,
    required this.level,
    required this.show,
    LetterSide? pick,
    this.form = LetterForm.mixed,
    this.choices = 3,
  }) : pick =
           pick ??
           (show == LetterSide.letter ? LetterSide.name : LetterSide.letter),
       super(type: typeId);

  factory LetterQuestionTemplate.fromJson(Map<String, dynamic> json) =>
      LetterQuestionTemplate(
        id: json['id'] as String,
        level: (json['level'] as num).toInt(),
        show: LetterSide.values.byName(json['show'] as String),
        pick: switch (json['pick']) {
          final String side => LetterSide.values.byName(side),
          _ => null,
        },
        form: LetterForm.values.byName(json['form'] as String? ?? 'mixed'),
        choices: (json['choices'] as num?)?.toInt() ?? 3,
      );

  static const String typeId = 'letter_mcq';

  /// The level whose letters it asks about.
  final int level;

  /// What the question shows, and what is picked: the letter and its name
  /// or sounds, either way round. [pick] defaults to the name for a shown
  /// letter, else the letter.
  final LetterSide show;
  final LetterSide pick;
  final LetterForm form;

  /// How many answers to pick from (the right one included).
  final int choices;

  @override
  List<Object?> get props => [...super.props, level, show, pick, form, choices];
}

/// One multiple-choice letter question, ready to ask.
class LetterQuestion extends Equatable {
  const LetterQuestion({
    required this.show,
    this.pick = LetterSide.letter,
    required this.answer,
    required this.choices,
    required this.capital,
  });

  /// A random question from [templates] about one of [pool], with wrong
  /// answers from the rest of [pool]. Avoids the letters in [avoid] (the
  /// last ones asked) while there are others to ask. Pass [about] to ask
  /// about that letter instead of a random one. A sounds question only asks
  /// about letters that have sounds (harakat don't count), and never
  /// offers two letters that
  /// sound the same (Ei, Ita and Iota all say ي).
  factory LetterQuestion.make({
    required List<LetterQuestionTemplate> templates,
    required List<CopticLetter> pool,
    Random? random,
    Iterable<String> avoid = const [],
    CopticLetter? about,
  }) {
    final r = random ?? Random();
    final t = templates[r.nextInt(templates.length)];
    final sounds = t.show == LetterSide.sound || t.pick == LetterSide.sound;
    final letters = sounds ? pool.where((l) => _hasSounds(l)).toList() : pool;
    final fresh = letters.where((l) => !avoid.contains(l.id)).toList();
    final from = fresh.isEmpty ? letters : fresh;
    final answer = about ?? from[r.nextInt(from.length)];
    final others = [...letters.where((l) => l.id != answer.id)]..shuffle(r);
    final choices = [answer];
    for (final l in others) {
      if (choices.length >= t.choices) break;
      if (sounds && choices.any((c) => _soundAlike(c, l))) continue;
      choices.add(l);
    }
    choices.shuffle(r);
    return LetterQuestion(
      show: t.show,
      pick: t.pick,
      answer: answer,
      choices: choices,
      capital: switch (t.form) {
        LetterForm.capital => true,
        LetterForm.small => false,
        LetterForm.mixed => r.nextBool(),
      },
    );
  }

  final LetterSide show;
  final LetterSide pick;
  final CopticLetter answer;

  /// Every answer offered, in the order shown; [answer] is one of them.
  final List<CopticLetter> choices;

  /// Letters are shown in capital form (else small).
  final bool capital;

  int get answerIndex => choices.indexOf(answer);

  /// [letter] as drawn (Avva Shenouda keys).
  String glyph(CopticLetter letter) => capital ? letter.capital : letter.small;

  /// [letter]'s sounds in [languageCode], e.g. "ب / ڤ".
  static String soundsOf(CopticLetter letter, String languageCode) =>
      plainSounds(letter, languageCode).join(' / ');

  /// [letter]'s sounds in [languageCode] without harakat (a fatha or
  /// kasra on its own is dropped), each once.
  static List<String> plainSounds(CopticLetter letter, String languageCode) => [
    ...{
      for (final sound in letter.soundsIn(languageCode))
        if (sound.replaceAll(_harakat, '').trim() case final s
            when s.isNotEmpty)
          s,
    },
  ];

  /// Arabic harakat, shadda, sukun and the dagger alif.
  static final _harakat = RegExp('[\u064B-\u065F\u0670]');

  static bool _hasSounds(CopticLetter l) =>
      l.sounds.isNotEmpty &&
      l.sounds.keys.every((lang) => plainSounds(l, lang).isNotEmpty);

  /// [a] and [b] say the same sounds in some language, so as choices they
  /// would look alike.
  static bool _soundAlike(CopticLetter a, CopticLetter b) => a.sounds.keys.any(
    (lang) => _sameSet(plainSounds(a, lang), plainSounds(b, lang)),
  );

  static bool _sameSet(List<String> a, List<String> b) =>
      a.length == b.length && a.toSet().containsAll(b);

  @override
  List<Object?> get props => [show, pick, answer, choices, capital];
}
