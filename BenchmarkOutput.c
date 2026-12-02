#include "PushSwap.h"
#include <string.h>
#include <unistd.h>

static const char	*strategy_name(t_strategy strategy)
{
	if (strategy == SIMPLE)
		return ("Simple");
	if (strategy == MEDIUM)
		return ("Medium");
	if (strategy == COMPLEX)
		return ("Complex");
	return ("Adaptive");
}

static const char	*strategy_complexity(t_strategy strategy)
{
	if (strategy == SIMPLE)
		return ("O(n^2)");
	if (strategy == MEDIUM)
		return ("O(n√n)");
	if (strategy == COMPLEX)
		return ("O(n log n)");
	return ("O(√n)");
}

static void	ft_putnbr(int number)
{
	char	buffer[12];
	int		index;
	char	digit;

	index = 0;
	if (number == 0)
		write(2, "0", 1);
	if (number < 0)
	{
		write(2, "-", 1);
		number = -number;
	}
	while (number > 0)
	{
		buffer[index++] = (number % 10) + '0';
		number /= 10;
	}
	while (index > 0)
	{
		digit = buffer[--index];
		write(2, &digit, 1);
	}
}

static void	ft_putdisorder(double disorder)
{
	int	whole;
	int	decimal;

	whole = (int)disorder;
	decimal = (int)((disorder - whole) * 100.0 + 0.5);
	if (decimal == 100)
	{
		whole++;
		decimal = 0;
	}
	ft_putnbr(whole);
	write(2, ".", 1);
	if (decimal < 10)
		write(2, "0", 1);
	ft_putnbr(decimal);
	write(2, "%", 1);
}

void	print_bench(t_stats *stats, t_strategy strategy)
{
	write(2, "[bench] disorder: ", 18);
	ft_putdisorder(stats->disorder);
	write(2, "\n[bench] strategy: ", 19);
	write(2, strategy_name(strategy), strlen(strategy_name(strategy)));
	write(2, " / ", 3);
	write(2, strategy_complexity(strategy), strlen(strategy_complexity(strategy)));
	write(2, "\n[bench] total_ops: ", 20);
	ft_putnbr(get_total(stats));
	write(2, "\n[bench] sa: ", 13);
	ft_putnbr(stats->sa);
	write(2, " sb: ", 5);
	ft_putnbr(stats->sb);
	write(2, " ss: ", 5);
	ft_putnbr(stats->ss);
	write(2, " pa: ", 5);
	ft_putnbr(stats->pa);
	write(2, " pb: ", 5);
	ft_putnbr(stats->pb);
	write(2, "\n[bench] ra: ", 13);
	ft_putnbr(stats->ra);
	write(2, " rb: ", 5);
	ft_putnbr(stats->rb);
	write(2, " rr: ", 5);
	ft_putnbr(stats->rr);
	write(2, " rra: ", 6);
	ft_putnbr(stats->rra);
	write(2, " rrb: ", 6);
	ft_putnbr(stats->rrb);
	write(2, " rrr: ", 6);
	ft_putnbr(stats->rrr);
	write(2, "\n", 1);
}
