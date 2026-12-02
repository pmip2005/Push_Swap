#include "PushSwap.h"

static int	same_word(const char *left, const char *right)
{
	while (*left && *left == *right)
	{
		left++;
		right++;
	}
	return (*left == *right);
}

static t_strategy	read_strategy(int *argc, char ***argv)
{
	const char	*flag;

	if (*argc < 2 || (*argv)[1][0] != '-' || (*argv)[1][1] != '-')
		return (ADAPTIVE);
	flag = (*argv)[1];
	if (!same_word(flag, "--simple") && !same_word(flag, "--medium")
		&& !same_word(flag, "--complex") && !same_word(flag, "--adaptive"))
		return (ADAPTIVE);
	(*argc)--;
	(*argv)++;
	if (same_word(flag, "--simple"))
		return (SIMPLE);
	if (same_word(flag, "--medium"))
		return (MEDIUM);
	if (same_word(flag, "--complex"))
		return (COMPLEX);
	return (ADAPTIVE);
}

static int	read_bench(int *argc, char ***argv)
{
	if (*argc >= 2 && same_word((*argv)[1], "--bench"))
	{
		(*argc)--;
		(*argv)++;
		return (1);
	}
	return (0);
}

int	main(int argc, char **argv)
{
	t_stack		a;
	t_stack		b;
	t_stats		stats;
	t_strategy	strategy;
	t_strategy	used_strategy;
	int		bench_mode;

	stats_init(&stats);
	stack_init(&a);
	stack_init(&b);
	bench_mode = read_bench(&argc, &argv);
	strategy = read_strategy(&argc, &argv);
	if (!bench_mode)
		bench_mode = read_bench(&argc, &argv);
	if (!parse_arguments(&a, argc, argv))
		return (write(2, "Error\n", 6), 1);
	set_disorder(&a, &stats);
	used_strategy = sort_stack(&a, &b, strategy, &stats);
	if (bench_mode)
		print_bench(&stats, used_strategy);
	return (stack_clear(&a), stack_clear(&b), 0);
}
