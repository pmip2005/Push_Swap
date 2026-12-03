/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   ft_utils.c                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: ppoco <ppoco@student.42lisboa.com>         +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2026/10/28 14:19:44 by ppoco             #+#    #+#             */
/*   Updated: 2026/12/03 20:56:35 by debento          ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "push_swap.h"

/* Numero de caracteres antes do '\0'. */
size_t	ft_strlen(const char *s)
{
	size_t	i;

	i = 0;
	while (s[i])
		i++;
	return (i);
}

/* Copia ate len caracteres de s a partir de start para uma nova string. */
char	*ft_substr(const char *s, unsigned int start, size_t len)
{
	size_t	i;
	size_t	source_len;
	char	*sub;

	if (!s)
		return (NULL);
	source_len = ft_strlen(s);
	if ((size_t)start >= source_len)
		len = 0;
	else if (len > source_len - start)
		len = source_len - start;
	sub = malloc(len + 1);
	if (!sub)
		return (NULL);
	i = 0;
	while (i < len)
	{
		sub[i] = s[start + i];
		i++;
	}
	sub[i] = '\0';
	return (sub);
}

/* Escreve a string s no descritor fd. */
void	ft_putstr_fd(const char *s, int fd)
{
	write(fd, s, ft_strlen(s));
}

/* Escreve o numero n em decimal no descritor fd. */
void	ft_putnbr_fd(long long n, int fd)
{
	char	digit;

	if (n < 0)
	{
		write(fd, "-", 1);
		n = -n;
	}
	if (n >= 10)
		ft_putnbr_fd(n / 10, fd);
	digit = '0' + n % 10;
	write(fd, &digit, 1);
}
