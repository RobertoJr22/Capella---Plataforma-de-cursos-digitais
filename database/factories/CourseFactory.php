<?php

namespace Database\Factories;

use App\Models\Course;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * Por omissão: curso publicado e gratuito. Usar ->paid() / ->draft() para outros casos.
 *
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Course>
 */
class CourseFactory extends Factory
{
    public function definition(): array
    {
        return [
            'title' => fake()->sentence(3),
            'description' => fake()->paragraph(),
            'thumbnail' => null,
            'instructor_id' => User::factory()->state(['role' => 'instructor']),
            'price' => 0,
            'status' => Course::STATUS_PUBLISHED,
            'published_at' => now(),
        ];
    }

    public function paid(float $price = 15000): static
    {
        return $this->state(['price' => $price]);
    }

    public function draft(): static
    {
        return $this->state(['status' => Course::STATUS_DRAFT, 'published_at' => null]);
    }
}
