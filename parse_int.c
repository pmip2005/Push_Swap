/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   parse_int.c                                        :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/11/18 22:29:50 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Le so digitos e verifica o limite antes de multiplicar, para que nem   */
/* tokens enormes provoquem overflow. Falha se nao houver nenhum digito.  */
static int	parse_magnitude(const char *text, long long limit, long long *acc)
{
	int	digit;

	*acc = 0;
	if (!*text)
		return (0);
	while (*text)
	{
		if (*text < '0' || *text > '9')
			return (0);
		digit = *text - '0';
		if (*acc > (limit - digit) / 10)
			return (0);
		*acc = *acc * 10 + digit;
		text++;
	}
	return (1);
}

/* Converte um token (sinal opcional + digitos) para int.                 */
/* Devolve 1 em sucesso e 0 em erro; so altera *value em sucesso.         */
int	parse_int(const char *text, int *value)
{
	int			sign;
	long long	limit;
	long long	acc;

	if (!text || !value)
		return (0);
	sign = 1;
	if (*text == '-' || *text == '+')
	{
		if (*text == '-')
			sign = -1;
		text++;
	}
	limit = INT_MAX;
	if (sign == -1)
		limit = -(long long)INT_MIN;
	if (!parse_magnitude(text, limit, &acc))
		return (0);
	*value = (int)(acc * sign);
	return (1);
}
