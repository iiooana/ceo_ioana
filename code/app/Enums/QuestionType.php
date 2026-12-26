<?php

namespace App\Enums;

enum QuestionType: string
{
    case Text = 'text';
    case Score = 'score';

    public const int MIN_SCORE = 0;

    public const int MAX_SCORE = 10;
}
