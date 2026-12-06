# Task 17: Driving Eligibility
# Take age and license status. A person can drive only if
# Age >= 18 AND Has_License = True.

age = int(input("Enter your age: "))
has_license_input = input("Do you have a license? (True/False): ")
has_license = has_license_input == "True"

if age >= 18 and has_license == True:
    print("You can drive")
else:
    print("You cannot drive")
